import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A throwaway database per test process, seeded with the demo data.
process.env.DATABASE_PATH = join(mkdtempSync(join(tmpdir(), "trip-hub-test-")), "test.db");
process.env.SEED_DEMO_DATA = "1";
