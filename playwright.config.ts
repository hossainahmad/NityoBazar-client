import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

// Playwright transpiles this config to CommonJS on Windows, so __dirname is used instead of import.meta.url.
const clientDir = __dirname;
const repoRoot = path.resolve(clientDir, "..");

const CLIENT_PORT = 3000;
const API_PORT = 4000;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${CLIENT_PORT}`;
const clientOrigin = new URL(baseURL).origin;
const reuseExistingServer = !process.env.CI;

/**
 * E2E suite runs against production builds (`next start` + compiled Express).
 * System Chrome is used (`channel: "chrome"`) so no Playwright browser download
 * is required on this machine or in CI images that ship Chrome.
 *
 * Build both workspaces before running (`npm run build`). The API webServer is
 * `server/scripts/e2e-server.mjs`, which boots the compiled Express app against
 * a disposable in-memory MongoDB — no local MongoDB service or cloud
 * credentials are required for E2E, and the database starts empty on every run.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop-chrome",
      use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 7"], channel: "chrome" },
    },
  ],
  webServer: [
    {
      command: "node server/scripts/e2e-server.mjs",
      url: `http://localhost:${API_PORT}/api/health`,
      cwd: repoRoot,
      reuseExistingServer,
      timeout: 120_000,
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: String(API_PORT),
        CLIENT_ORIGIN: clientOrigin,
        API_PUBLIC_URL: `http://localhost:${API_PORT}`,
        // The E2E API runs on plain HTTP localhost, so cookies must not be Secure.
        COOKIE_SECURE: "false",
      },
    },
    {
      command: "npm run start -w @nityobazar/client",
      url: baseURL,
      cwd: repoRoot,
      reuseExistingServer,
      timeout: 120_000,
      env: {
        ...process.env,
        NODE_ENV: "production",
        PORT: String(CLIENT_PORT),
      },
    },
  ],
});
