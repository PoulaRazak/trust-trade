// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const ignored = (path: string) =>
  spawnSync("git", ["check-ignore", "-q", "--no-index", path]).status === 0;

describe("environment files", () => {
  test.each([".env", ".env.local", ".env.production"])("%s is ignored", (path) => {
    expect(ignored(path)).toBe(true);
  });

  test(".env.example is committed", () => {
    expect(ignored(".env.example")).toBe(false);
  });

  test(".env.example lists every setting with placeholders only", () => {
    expect(existsSync(".env.example")).toBe(true);
    const settings = Object.fromEntries(
      readFileSync(".env.example", "utf8")
        .split(/\r?\n/)
        .filter((line) => line && !line.startsWith("#"))
        .map((line) => [line.split("=")[0], line.slice(line.indexOf("=") + 1)]),
    );
    expect(settings).toEqual({
      APP_ENV: "local",
      DATABASE_URL: "postgresql://USER:PASSWORD@localhost:5432/DATABASE",
      LOG_LEVEL: "info",
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_PUBLISHABLE_KEY: "PUBLISHABLE_KEY",
      // Too short on purpose, so that a copied placeholder is refused at start-up.
      ATTEMPT_HASH_KEY: "REPLACE_WITH_RANDOM_TEXT",
      CLIENT_IP_HEADER: "",
    });
  });
});
