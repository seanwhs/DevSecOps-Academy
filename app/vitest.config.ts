import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["**/*.flaky.ts", "**/node_modules/**"],
    environment: "node",
    // Deterministic teardown: fixtures in src/tests/fixtures are specimens for
    // workbook labs and are not executed as tests.
    passWithNoTests: false,
  },
});
