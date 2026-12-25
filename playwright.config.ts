import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

// The account tests need the local Supabase stack: run them with `npm run test:e2e:accounts`.
const ACCOUNTS = "**/accounts/*.spec.ts";
const withAccounts = Boolean(process.env.ACCOUNT_TESTS_RUN);
/** The same build, with a sign-in service that can't be reached. */
const OUTAGE_PORT = 3101;

// The server refuses to start without these. Outside the account tests no page needs them.
const env = {
  APP_ENV: process.env.APP_ENV ?? "local",
  DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://USER:PASSWORD@localhost:5432/DATABASE",
  SUPABASE_URL: process.env.SUPABASE_URL ?? "http://127.0.0.1:54321",
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? "PUBLISHABLE_KEY",
  ATTEMPT_HASH_KEY: process.env.ATTEMPT_HASH_KEY ?? "for-browser-tests-only-never-a-real-key",
  CLIENT_IP_HEADER: process.env.CLIENT_IP_HEADER ?? "",
};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: "chromium", testIgnore: ACCOUNTS, use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", testIgnore: ACCOUNTS, use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", testIgnore: ACCOUNTS, use: { ...devices["Desktop Safari"] } },
    { name: "msedge", testIgnore: ACCOUNTS, use: { ...devices["Desktop Edge"], channel: "msedge" } },
    { name: "iphone", testIgnore: ACCOUNTS, use: { ...devices["iPhone 15"] } },
    { name: "pixel", testIgnore: ACCOUNTS, use: { ...devices["Pixel 7"] } },
    ...(withAccounts
      ? [{ name: "accounts", testMatch: ACCOUNTS, use: { ...devices["Desktop Chrome"] } }]
      : []),
  ],
  webServer: [
    {
      command: `npm run build && npm run start -- --port ${PORT}`,
      url: `http://localhost:${PORT}/ar`,
      reuseExistingServer: false,
      env,
      timeout: 300_000,
    },
    ...(withAccounts
      ? [
          {
            command: `npm run start -- --port ${OUTAGE_PORT}`,
            url: `http://localhost:${OUTAGE_PORT}/ar`,
            reuseExistingServer: false,
            env: { ...env, SUPABASE_URL: "http://127.0.0.1:1" },
          },
        ]
      : []),
  ],
});
