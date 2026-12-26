import { fileURLToPath } from "node:url";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Database tests: real local Postgres, one file at a time. Needs `npm run db:start`.
export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: { alias: { "server-only": local("./tests/fixtures/empty-module.ts") } },
  test: {
    environment: "node",
    // Fake settings, so that code reading `platform/config` can run.
    env: {
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_PUBLISHABLE_KEY: "PUBLISHABLE_KEY",
      ATTEMPT_HASH_KEY: "for-tests-only-never-a-real-key-000",
    },
    include: ["tests/db/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
