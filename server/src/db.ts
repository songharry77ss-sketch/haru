/**
 * Database access. One SQL dialect (SQLite), two drivers:
 *
 *  - d1.ts      Cloudflare D1, used by the deployed Worker
 *  - sqlite.ts  Node's built-in SQLite, used by local development and tests
 *
 * The entry point (worker.ts, index.ts or a test) picks the driver with `setDb`. The tables are in server/migrations.
 */
export type Row = Record<string, unknown>;

/** SQL with `?` placeholders, and the values for them. */
export type Statement = [sql: string, params?: unknown[]];

export interface Db {
  driver: "d1" | "sqlite";
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Runs the statements in order, all or nothing. `changes()` in a statement is the row count of the one before it. */
  batch(statements: Statement[]): Promise<Row[][]>;
}

let current: Db | null = null;

export function setDb(db: Db) {
  current = db;
}

export function getDb(): Db {
  if (!current) throw new Error("setDb was not called");
  return current;
}

export async function query<T = Row>(sql: string, params?: unknown[]): Promise<T[]> {
  return getDb().query<T>(sql, params);
}

export async function one<T = Row>(sql: string, params?: unknown[]): Promise<T | undefined> {
  return (await query<T>(sql, params))[0];
}

export async function batch(statements: Statement[]): Promise<Row[][]> {
  return getDb().batch(statements);
}
