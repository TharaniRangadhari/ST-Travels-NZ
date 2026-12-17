import "server-only";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { env, seedDemo } from "../env";
import { migrations } from "./migrations";
import { seed, seedReference } from "./seed";
import { transaction } from "./transaction";

export { transaction };

// One SQLite connection per server process. Node's built-in driver is synchronous,
// which suits SQLite: each query is a local file read with no network round trip.
// Kept on globalThis so hot reloads in development reuse it instead of leaking handles.
const globalForDb = globalThis as unknown as { tripHubDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (!globalForDb.tripHubDb) globalForDb.tripHubDb = open();
  return globalForDb.tripHubDb;
}

function open() {
  const path = env.DATABASE_PATH;
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const conn = new DatabaseSync(path);
  conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(conn);
  const fresh = !conn.prepare("SELECT 1 FROM faqs LIMIT 1").get();
  if (fresh) seed(conn, { demo: seedDemo });
  else seedReference(conn); // content tables added by later migrations
  return conn;
}

function migrate(conn: DatabaseSync) {
  conn.exec("CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)");
  const done = new Set((conn.prepare("SELECT id FROM schema_migrations").all() as { id: number }[]).map((r) => r.id));
  for (const m of migrations) {
    if (done.has(m.id)) continue;
    transaction(conn, () => {
      conn.exec(m.sql);
      conn.prepare("INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)").run(m.id, m.name, new Date().toISOString());
    });
  }
}

export function tx<T>(fn: () => T): T {
  return transaction(db(), fn);
}

// node:sqlite returns rows with a null prototype; copy them into plain objects so they can
// be passed to client components and serialised like any other value.
const plain = <T>(row: unknown) => ({ ...(row as object) }) as T;

export function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
  return db().prepare(sql).all(...params).map((r) => plain<T>(r));
}

export function get<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
  const row = db().prepare(sql).get(...params);
  return row === undefined ? undefined : plain<T>(row);
}

export function run(sql: string, ...params: SQLInputValue[]) {
  return db().prepare(sql).run(...params);
}

/** Next human-friendly reference for a prefix, e.g. ENQ-312. Call inside a transaction. */
export function nextRef(prefix: string, start = 100): string {
  const row = get<{ value: number }>(
    "INSERT INTO counters (prefix, value) VALUES (?, ?) ON CONFLICT(prefix) DO UPDATE SET value = value + 1 RETURNING value",
    prefix,
    start,
  );
  return `${prefix}-${row!.value}`;
}

export const nowIso = () => new Date().toISOString();
