// Playwright smoke/E2E: routes, 404 fallback, sandbox controls, 3D fallback,
// zero console/page errors. Runs against `vite preview` (published build).
import { defineConfig, devices } from "@playwright/test";

// Match the base path used by the production Vite build. GitHub Pages hosts
// project sites below /<repository-name>/ rather than at the domain root.
const basePath = process.env.VITE_BASE ?? "/";
const appUrl = new URL(basePath, "http://localhost:4173").toString();

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: appUrl,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: appUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
