import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: {
      "server-only": fileURLToPath(new URL("./tests/fixtures/empty-module.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    // Fake settings, so that code reading `platform/config` can run.
    env: {
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_PUBLISHABLE_KEY: "PUBLISHABLE_KEY",
      ATTEMPT_HASH_KEY: "for-tests-only-never-a-real-key-000",
    },
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/unit/setup.ts"],
  },
});
