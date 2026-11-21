import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Two suites, run separately in CI so a failure says which layer broke:
 *
 *   unit         pure functions, the JWT, the middleware. No database.
 *   integration  server actions, gamification and the API routes against a
 *                real MongoDB (an in-memory one, started per run).
 *
 * Browser tests live in tests/e2e and run under Playwright, not here.
 */
const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": src } },
  test: {
    // Long enough for bcrypt and a cold mongod; short enough to catch a hang.
    testTimeout: 30_000,
    env: {
      AUTH_SECRET: "test-secret-that-is-long-enough-1234567890",
      TZ: "Africa/Cairo",
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/global-setup.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          hookTimeout: 120_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/middleware.ts", "src/app/api/**", "src/app/actions/**"],
      exclude: ["src/lib/demo.ts", "src/lib/types.ts"],
      reporter: ["text-summary", "html", "lcov"],
      reportsDirectory: "coverage",
    },
  },
});
