import type { Db, Row, Statement } from "./db.js";

interface Prepared {
  bind(...values: unknown[]): Prepared;
  all<T = Row>(): Promise<{ results: T[] }>;
}

/** The part of Cloudflare's D1 binding this app uses. */
export interface D1Binding {
  prepare(sql: string): Prepared;
  batch(statements: Prepared[]): Promise<{ results: Row[] }[]>;
}

export function d1(binding: D1Binding): Db {
  const prepare = ([sql, params = []]: Statement) => binding.prepare(sql).bind(...params);
  return {
    driver: "d1",
    query: async <T,>(sql: string, params?: unknown[]) => (await prepare([sql, params]).all<T>()).results,
    // D1 runs a batch as one transaction.
    batch: async (statements) => (await binding.batch(statements.map(prepare))).map((r) => r.results),
  };
}
