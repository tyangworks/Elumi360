import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e-profiles",
  fullyParallel: false,
  workers: 1,
  globalTimeout: 120_000,
  timeout: 20_000,
  forbidOnly: true,
  retries: 0,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
  },
});
