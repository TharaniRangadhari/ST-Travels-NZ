// Consistent online backup of the database, safe while the site is running.
//   node scripts/ops/backup-db.mjs [target]      (default: backups/trip-hub-YYYYMMDD-HHMM.db)
// Uses SQLite's VACUUM INTO through Node's built-in driver, so no sqlite3 tool is needed on the host.
// The copy contains encrypted passport numbers: store it apart from DATA_ENCRYPTION_KEY.
import { mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const source = process.env.DATABASE_PATH ?? ".data/trip-hub.db";
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
const target = process.argv[2] ?? `backups/trip-hub-${stamp}.db`;

mkdirSync(dirname(target), { recursive: true });
const db = new DatabaseSync(source, { readOnly: true });
db.prepare("VACUUM INTO ?").run(target);
db.close();

const check = new DatabaseSync(target, { readOnly: true });
const { integrity_check: result } = check.prepare("PRAGMA integrity_check").get();
check.close();
if (result !== "ok") {
  console.error(`Backup written to ${target} but failed its integrity check: ${result}`);
  process.exit(1);
}
console.log(`Backup written to ${target} (${Math.round(statSync(target).size / 1024)} KB, integrity ok).`);
