import type { DatabaseSync } from "node:sqlite";

/**
 * Runs fn inside a transaction; rolls back if it throws.
 * Inside another transaction it uses a savepoint, so helpers can be called on their own or nested.
 */
let depth = 0;
export function transaction<T>(conn: DatabaseSync, fn: () => T): T {
  const nested = conn.isTransaction;
  const savepoint = `sp${++depth}`;
  conn.exec(nested ? `SAVEPOINT ${savepoint}` : "BEGIN IMMEDIATE");
  try {
    const result = fn();
    conn.exec(nested ? `RELEASE ${savepoint}` : "COMMIT");
    return result;
  } catch (e) {
    conn.exec(nested ? `ROLLBACK TO ${savepoint}; RELEASE ${savepoint}` : "ROLLBACK");
    throw e;
  } finally {
    depth--;
  }
}
