import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const ci = !!process.env.CI;
// Smoke tests can target a deployed site instead of the local test server.
const remote = process.env.SMOKE_BASE_URL;

// The tests run against their own server and database (.data/e2e.db, reset on every run), so
// they always start from the same demo data and never touch the database `npm run dev` uses.
// Locally it's a dev server in its own build folder; CI tests the production build.
// Locally the installed Edge is used, so no browser download is needed.
//
// Two suites share the server:
//   e2e         tests/e2e: API rules, accessibility, keyboard and the main journeys
//   automation  tests/automation: UI automation with page objects (tests/automation/README.md)
//   smoke       tests/smoke: short, read-only release check; with SMOKE_BASE_URL it runs against
//               that site and no local server is started (npm run test:smoke)
// Run one with --project, e.g. npm run test:automation.
export default defineConfig({
  projects: [
    { name: "e2e", testDir: "tests/e2e" },
    { name: "automation", testDir: "tests/automation/specs" },
    { name: "smoke", testDir: "tests/smoke" },
  ],
  fullyParallel: false,
  workers: 1,
  retries: ci ? 1 : 0,
  timeout: 60_000,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: remote ?? `http://localhost:${PORT}`,
    // Only for a local https test with a self-signed certificate; never set it for a real site.
    ignoreHTTPSErrors: process.env.SMOKE_IGNORE_HTTPS_ERRORS === "1",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    channel: ci ? undefined : "msedge",
  },
  webServer: remote ? undefined : {
    command: ci
      ? `node scripts/dev/e2e-reset.mjs && npx next build && npx next start -p ${PORT}`
      : `node scripts/dev/e2e-reset.mjs && npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      DATABASE_PATH: ".data/e2e.db",
      SEED_DEMO_DATA: "1",
      // Lets API tests act as different visitors via X-Forwarded-For (see tests/e2e/api.spec.ts).
      TRUST_PROXY: "1",
      SITE_URL: `http://localhost:${PORT}`,
      NEXT_DIST_DIR: ".next-e2e",
      // Throwaway key for the test database only.
      DATA_ENCRYPTION_KEY: "0".repeat(64),
    },
  },
});
