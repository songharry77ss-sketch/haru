import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { fileURLToPath } from "node:url";
import type { Db, Row, Statement } from "./db.js";

const MIGRATIONS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../migrations");

/** Opens (and creates, when it is new) a SQLite file with the same tables as the D1 database. */
export function openSqlite(file: string): Db & { close(): void } {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON");
  const applied = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  const files = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort();
  for (const [i, name] of files.entries()) {
    if (i < applied) continue;
    db.exec(`BEGIN;\n${fs.readFileSync(path.join(MIGRATIONS, name), "utf8")}\nPRAGMA user_version = ${i + 1};\nCOMMIT;`);
  }
  const run = ([sql, params = []]: Statement) => db.prepare(sql).all(...(params as SQLInputValue[])) as Row[];
  return {
    driver: "sqlite",
    query: async <T,>(sql: string, params?: unknown[]) => run([sql, params]) as T[],
    batch: async (statements) => {
      db.exec("BEGIN");
      try {
        const results = statements.map(run);
        db.exec("COMMIT");
        return results;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
    close: () => db.close(),
  };
}
