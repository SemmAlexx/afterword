import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
export default defineConfig({
  testDir: "frontend/tests",
  workers: 1,
  retries: 0,
  timeout: 45000,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8821",
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
    launchOptions: { chromiumSandbox: process.env.GITHUB_ACTIONS !== "true" },
  },
  webServer: {
    command: "node scripts/stack.mjs --test",
    url: "http://127.0.0.1:8821/api/health",
    timeout: 60000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 20000 },
  },
});
