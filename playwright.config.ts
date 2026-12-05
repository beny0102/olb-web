import { defineConfig, devices } from "@playwright/test";

const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 3210);
const API_PORT = Number(process.env.E2E_API_PORT ?? 4311);
const WEB_ORIGIN = `http://127.0.0.1:${WEB_PORT}`;
const SSR_API_ORIGIN = `http://127.0.0.1:${API_PORT}`;

/**
 * Browser calls use a dedicated origin that `page.route` intercepts in every
 * test; the server-rendered portal pages use the small mock API process.
 * Both origins are allowed by the enforced CSP because they are passed to the
 * production build.
 */
export const BROWSER_API_ORIGIN = process.env.E2E_BROWSER_API_ORIGIN ?? "http://api.olb.test";

export default defineConfig({
  testDir: "./e2e",
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  use: {
    baseURL: WEB_ORIGIN,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node e2e/support/mock-api.mjs",
      url: `${SSR_API_ORIGIN}/health/ready`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: { E2E_API_PORT: String(API_PORT) },
    },
    {
      command: "node e2e/support/start-web.mjs",
      url: WEB_ORIGIN,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        E2E_WEB_PORT: String(WEB_PORT),
        E2E_SKIP_BUILD: process.env.E2E_SKIP_BUILD ?? "",
        API_URL: SSR_API_ORIGIN,
        NEXT_PUBLIC_API_URL: BROWSER_API_ORIGIN,
      },
    },
  ],
});
