import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

/**
 * Unit tests for pure code (pnpm test). Browser tests are Playwright's
 * (tests/e2e, pnpm test:e2e).
 */
export default defineConfig({
  resolve: {
    alias: [
      // Throws outside Next's server runtime; the modules under test are
      // server code, so an empty module stands in.
      { find: "server-only", replacement: `${root}tests/support/empty.ts` },
      { find: /^@\//, replacement: root },
    ],
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
