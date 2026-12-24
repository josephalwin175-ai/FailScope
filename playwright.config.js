import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./browser",
  timeout: 35000,
  use: {
    channel: process.env.BROWSER_CHANNEL || "chrome",
    baseURL: "http://127.0.0.1:4378",
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "node server/index.js",
    env: { PORT: "4378", MONGODB_DB: "failscope_browser_test" },
    url: "http://127.0.0.1:4378",
    reuseExistingServer: false,
  },
});
