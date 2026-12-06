import { defineConfig } from "@playwright/test";
import { ADMIN_STATE, BASE_URL, PORT } from "./tests/e2e/support/env.mts";

/**
 * Browser tests (pnpm test:e2e). Local only: env.mts refuses any Supabase
 * other than the local stack.
 *
 * The server is a production build (`next build` + `next start`) against the
 * local stack, so caching and prefetching behave as on the live site. Fixture
 * rows are seeded first, because public pages are prerendered at build time.
 * Tests share one database, so they run one at a time.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  globalTeardown: "./tests/e2e/support/teardown.ts",
  use: {
    baseURL: BASE_URL,
    // The installed Chrome: no browser download needed.
    channel: "chrome",
    viewport: { width: 1280, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "e2e",
      testMatch: /\.spec\.ts/,
      dependencies: ["setup"],
      use: { storageState: ADMIN_STATE },
    },
  ],
  webServer: {
    command: [
      "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/e2e/support/fixtures-cli.mts seed",
      // `use cache` entries survive builds; drop them so pages read the fixtures.
      "rm -rf .next/cache",
      "pnpm exec next build",
      `pnpm exec next start -p ${PORT}`,
    ].join(" && "),
    url: `${BASE_URL}/robots.txt`,
    // A fresh build every run: the fixtures must be in the prerendered pages.
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
