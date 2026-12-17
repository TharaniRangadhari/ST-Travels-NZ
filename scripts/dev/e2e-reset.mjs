// Deletes the browser-test database so every test run starts from the same demo data.
import { rmSync } from "node:fs";

const db = process.env.DATABASE_PATH ?? ".data/e2e.db";
for (const suffix of ["", "-wal", "-shm"]) rmSync(db + suffix, { force: true });
console.log(`Reset ${db}`);
