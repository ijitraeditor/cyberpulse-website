import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) throw new Error("TEST_DATABASE_URL is required for e2e tests");

// Own port, so a running dev server (3000, dev database) is never reused.
const baseURL = "http://localhost:3400";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "tsx tests/e2e/fake-paypal-server.ts",
      url: "http://localhost:3401/health",
      reuseExistingServer: false,
    },
    {
    // Seed before building: pages are prerendered from the database.
    command: "tsx tests/e2e/seed.ts && npm run build && npm start -- -p 3400",
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      DATABASE_URL: testDatabaseUrl,
      AUTH_URL: baseURL,
      SITE_URL: baseURL,
      SITE_NOINDEX: "",
      SEED_ADMIN_EMAIL: "admin@example.test",
      SEED_ADMIN_PASSWORD: "test-password-123",
      PAYPAL_API_BASE: "http://localhost:3401",
      PAYPAL_ENV: "sandbox",
      PAYPAL_CLIENT_ID: "test",
      PAYPAL_CLIENT_SECRET: "test",
      PAYPAL_WEBHOOK_ID: "test",
      // Empty: the form shows bank transfer only, since the real PayPal buttons need paypal.com.
      NEXT_PUBLIC_PAYPAL_CLIENT_ID: "",
      ORGANIZER_NOTIFY_EMAIL: "",
      SMTP_HOST: "",
    },
    },
  ],
});
