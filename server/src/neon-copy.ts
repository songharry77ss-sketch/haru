import { createHash } from "node:crypto";
import postgres from "postgres";
import type { D1Binding } from "./d1.js";

// 2027-01-01 Neon(Postgres) → Cloudflare D1 이전에만 쓰는 파일. 이전이 끝나면 지운다.
// 기록(migration_log)에는 표마다 줄 수와 같은지 여부만 남기고 내용은 남기지 않는다.

const TABLES: Record<string, string[]> = {
  users: ["id", "token_hash", "recovery_code", "guardian_code", "nickname", "age_group", "character", "pet_name", "coins", "gems", "daily_limit_min", "created_at"],
  pets: ["user_id", "intimacy", "fullness", "energy", "mood", "mood_until", "equipped", "theme", "last_tick"],
  inventory: ["user_id", "item_id", "acquired_at"],
  events: ["id", "user_id", "type", "data", "created_at"],
  messages: ["id", "user_id", "role", "content", "emotion", "risk", "created_at"],
  diary: ["id", "user_id", "day", "content", "mood", "created_at"],
  usage: ["user_id", "day", "seconds"],
  rewards: ["user_id", "day", "kind", "count"],
};
type Rows = Record<string, unknown>[];

const digest = (rows: Rows, cols: string[]) =>
  createHash("sha256").update(rows.map((r) => JSON.stringify(cols.map((c) => r[c] ?? null))).sort().join("\n")).digest("hex");

function databaseUrl(): string {
  const found =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    Object.entries(process.env).find(([k, v]) => v && /(^|_)(DATABASE|POSTGRES)_URL$/.test(k) && /^postgres(ql)?:\/\//.test(v))?.[1];
  if (!found) throw new Error("DATABASE_URL is not set");
  const url = new URL(found);
  url.search = "";
  return url.toString();
}

/** Everything in Neon at one moment (a single read-only snapshot). */
async function readNeon() {
  const sql = postgres(databaseUrl(), {
    prepare: false,
    max: 1,
    connect_timeout: 10,
    ssl: "require",
    onnotice: () => undefined,
    types: { bigint: { to: 20, from: [20], serialize: (x: number) => String(x), parse: (x: string) => Number(x) } },
  });
  try {
    return await sql.begin("isolation level repeatable read read only", async (tx) => {
      const columns = await tx.unsafe("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'");
      const extra = columns.filter((c) => !TABLES[c.table_name as string]?.includes(c.column_name as string)).map((c) => `${c.table_name}.${c.column_name}`);
      const data: Record<string, Rows> = {};
      for (const [table, cols] of Object.entries(TABLES)) data[table] = [...(await tx.unsafe(`SELECT ${cols.join(", ")} FROM ${table}`))] as Rows;
      return { data, extra };
    });
  } finally {
    await sql.end({ timeout: 5 });
  }
}

const digests = (data: Record<string, Rows>) => Object.fromEntries(Object.entries(TABLES).map(([t, cols]) => [t, digest(data[t]!, cols)]));

async function log(d1: D1Binding, kind: string, ok: boolean, detail: unknown, hashes: unknown) {
  await d1
    .prepare("INSERT INTO migration_log (at, kind, ok, detail, hashes) VALUES (?, ?, ?, ?, ?)")
    .bind(Date.now(), kind, ok ? 1 : 0, JSON.stringify(detail), JSON.stringify(hashes))
    .all();
}

async function ensureLog(d1: D1Binding) {
  await d1.prepare("CREATE TABLE IF NOT EXISTS migration_log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL, ok INTEGER NOT NULL, detail TEXT NOT NULL, hashes TEXT NOT NULL)").all();
}

/** Replaces everything in D1 with what is in Neon now, in one transaction, then reads it back and compares. */
async function copyFromNeon(d1: D1Binding, kind: "final") {
  const { data, extra } = await readNeon();
  const work = Object.keys(TABLES).reverse().map((t) => d1.prepare(`DELETE FROM ${t}`));
  for (const [table, cols] of Object.entries(TABLES)) {
    const insert = `INSERT INTO ${table} (${cols.join(", ")}) SELECT ${cols.map((c) => `json_extract(value, '$.${c}')`).join(", ")} FROM json_each(?)`;
    let chunk: string[] = [];
    let size = 0;
    const flush = () => {
      if (chunk.length) work.push(d1.prepare(insert).bind(`[${chunk.join(",")}]`));
      chunk = [];
      size = 0;
    };
    for (const row of data[table]!) {
      const text = JSON.stringify(row);
      if (size + text.length > 250_000) flush();
      chunk.push(text);
      size += text.length;
    }
    flush();
  }
  await d1.batch(work);

  const hashes = digests(data);
  const detail: Record<string, unknown> = { extra };
  let ok = extra.length === 0;
  for (const [table, cols] of Object.entries(TABLES)) {
    const { results } = await d1.prepare(`SELECT ${cols.join(", ")} FROM ${table}`).all();
    const same = digest(results, cols) === hashes[table];
    ok &&= same;
    detail[table] = { neon: data[table]!.length, d1: results.length, same };
  }
  await log(d1, kind, ok, detail, hashes);
  return ok;
}

/** After the switch: did anything still reach Neon after the final copy? */
async function checkDrift(d1: D1Binding) {
  const { results } = await d1.prepare("SELECT hashes FROM migration_log WHERE kind = 'final' AND ok = 1 ORDER BY id DESC LIMIT 1").all<{ hashes: string }>();
  const { data } = await readNeon();
  const now = digests(data);
  const before = JSON.parse(results[0]!.hashes) as Record<string, string>;
  const changed = Object.keys(TABLES).filter((t) => now[t] !== before[t]);
  await log(d1, "drift", changed.length === 0, { changed }, {});
}

let open = false;

/** True once the final copy is in D1 and identical to Neon. */
export async function finished(d1: D1Binding): Promise<boolean> {
  if (open) return true;
  const { results } = await d1.prepare("SELECT 1 FROM migration_log WHERE kind = 'final' AND ok = 1 LIMIT 1").all();
  return (open = results.length > 0);
}

/** One step a minute: note that the old version is gone, copy for the last time, then watch Neon for late writes. */
export async function move(d1: D1Binding) {
  await ensureLog(d1);
  const { results } = await d1.prepare("SELECT kind, max(ok) AS ok, count(*) AS n FROM migration_log GROUP BY kind").all<{ kind: string; ok: number; n: number }>();
  const step = (kind: string) => results.find((r) => r.kind === kind);
  if (!step("closed")) return log(d1, "closed", true, {}, {});
  if (!step("final")?.ok) return copyFromNeon(d1, "final");
  if ((step("drift")?.n ?? 0) < 5) return checkDrift(d1);
}
