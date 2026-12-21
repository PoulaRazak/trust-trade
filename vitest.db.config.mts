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
    include: ["tests/db/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
