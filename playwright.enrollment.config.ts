import { defineConfig } from "@playwright/test";

// Dedicated disposable Supabase stack with public signup and a free session.
export default defineConfig({
  testDir: "./e2e-enrollment",
  workers: 1,
  forbidOnly: true,
  reporter: "line",
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "off",
    screenshot: "off",
    video: "off",
  },
});
