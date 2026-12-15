import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3100);
const SWIFTSHADER = ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"];

// Browser tests run against a production build. CI installs the browsers;
// locally run `npx playwright install chromium webkit` once first.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    // software WebGL, so headless Chrome draws the city as a visitor's would
    {
      name: "chromium",
      testIgnore: /phone\.spec/,
      use: { ...devices["Desktop Chrome"], launchOptions: { args: SWIFTSHADER } },
    },
    { name: "webkit", testIgnore: /phone\.spec/, use: { ...devices["Desktop Safari"] } },
    // a phone with touch, drawing the city the same way
    { name: "phone", testMatch: /phone\.spec/, use: { ...devices["Pixel 7"], launchOptions: { args: SWIFTSHADER } } },
  ],
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
