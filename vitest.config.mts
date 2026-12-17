import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: here("./src/") },
      { find: /^@data\//, replacement: here("./data/") },
      // "server-only" throws outside React Server Components; tests run server code directly.
      { find: /^server-only$/, replacement: here("./tests/unit/stubs/server-only.ts") },
    ],
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    // Each test file gets a fresh throwaway database (see setup.ts).
    setupFiles: ["tests/unit/setup.ts"],
    pool: "forks",
  },
});
