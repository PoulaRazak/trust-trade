// Runs the account browser tests against the local Supabase stack, never another server.
// Extra arguments go to Playwright. No setting is printed.
import { execSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import postgres from "postgres";

const status = execSync("npx --no-install supabase status -o env --agent no", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});
const value = (name) => status.match(new RegExp(`^${name}="?([^"\\r\\n]+)"?`, "m"))?.[1] ?? "";
const isLocal = (url) =>
  URL.canParse(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

const [database, api, inbox] = ["DB_URL", "API_URL", "MAILPIT_URL"].map(value);
if (![database, api, inbox].every(isLocal)) {
  console.error("The local stack is not running. Start it with `npm run db:start`.");
  process.exit(1);
}

const run = `e2e-${randomBytes(4).toString("hex")}`;
const { status: code } = spawnSync(
  process.execPath,
  ["node_modules/@playwright/test/cli.js", "test", "--project=accounts", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      APP_ENV: "local",
      DATABASE_URL: database,
      SUPABASE_URL: api,
      SUPABASE_PUBLISHABLE_KEY: value("PUBLISHABLE_KEY"),
      ATTEMPT_HASH_KEY: randomBytes(32).toString("hex"),
      // Lets each test come from its own address, so the limits don't mix.
      CLIENT_IP_HEADER: "x-test-source",
      ACCOUNT_TESTS_RUN: run,
      ACCOUNT_TESTS_INBOX: inbox,
    },
  },
);

const sql = postgres(database, { max: 1 });
await sql`delete from auth.users where email like ${`${run}-%@example.test`}`;
await sql.end();
process.exit(code ?? 1);
