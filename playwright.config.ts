import { defineConfig, devices } from "@playwright/test";

// Playwright transpiles this config to CommonJS on Windows, so __dirname is used instead of import.meta.url.
const clientDir = __dirname;

const CLIENT_PORT = 3000;
const API_PORT = 4000;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${CLIENT_PORT}`;
const apiOrigin = process.env.E2E_API_ORIGIN ?? `http://localhost:${API_PORT}`;
const clientOrigin = new URL(baseURL).origin;
const reuseExistingServer = !process.env.CI;

/**
 * E2E suite runs against a production build (`next start`).
 * System Chrome is used (`channel: "chrome"`) so no Playwright browser download
 * is required on this machine or in CI images that ship Chrome.
 *
 * Build the client first (`npm run build`). The Express API lives in its own
 * repository and must be running on :4000 (with the demo catalogue seeded)
 * before E2E runs — for example `node scripts/e2e-server.mjs` from
 * NityoBazar-server after building it. Set E2E_API_COMMAND (and optionally
 * E2E_API_CWD) to let Playwright launch that API command automatically during
 * the run; otherwise no API process is started or stopped here.
 */
const apiWebServer = process.env.E2E_API_COMMAND
  ? [
      {
        command: process.env.E2E_API_COMMAND,
        url: `${apiOrigin}/api/health`,
        cwd: process.env.E2E_API_CWD ?? clientDir,
        reuseExistingServer,
        timeout: 120_000,
        env: {
          ...process.env,
          NODE_ENV: "production",
          PORT: String(API_PORT),
          CLIENT_ORIGIN: clientOrigin,
          API_PUBLIC_URL: apiOrigin,
          // Local E2E runs on plain HTTP localhost, so cookies must not be Secure.
          COOKIE_SECURE: "false",
        },
      },
    ]
  : [];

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
    ...apiWebServer,
    {
      command: "npm run start",
      url: baseURL,
      cwd: clientDir,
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
