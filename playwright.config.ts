import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3111";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: "npm start -- -p 3111", url: baseURL, reuseExistingServer: !process.env.CI },
});
