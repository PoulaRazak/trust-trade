// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { PUBLIC_ENV_ALLOWLIST } from "./public-env-allowlist";
import { PRODUCT, sourceFiles } from "./source-files";

const NEVER = /SECRET|PASSWORD|SERVICE_ROLE/;
const SENSITIVE = /SECRET|KEY|TOKEN|PASSWORD|SERVICE_ROLE|DATABASE/;

const rejected = (name: string, allowed: string[]) =>
  NEVER.test(name) || (SENSITIVE.test(name) && !allowed.includes(name));

const publicNames = (content: string) => content.match(/NEXT_PUBLIC_[A-Z0-9_]+/g) ?? [];

const otherEnvUse = (content: string) =>
  content.match(/process\.env(?!\.(NEXT_RUNTIME|NODE_ENV)\b)/g) ?? [];

describe("environment names", () => {
  const files = [...sourceFiles(...PRODUCT, "scripts"), ".env.example"].filter(existsSync);

  test("no secret has a NEXT_PUBLIC_ name", () => {
    const hits = files.flatMap((path) =>
      publicNames(readFileSync(path, "utf8"))
        .filter((name) => rejected(name, PUBLIC_ENV_ALLOWLIST))
        .map((name) => `${path}: ${name}`),
    );
    expect(hits).toEqual([]);
  });

  test("the rule holds for the allow-list too", () => {
    expect(rejected("NEXT_PUBLIC_API_SECRET", ["NEXT_PUBLIC_API_SECRET"])).toBe(true);
    expect(rejected("NEXT_PUBLIC_PUBLISHABLE_KEY", [])).toBe(true);
    expect(rejected("NEXT_PUBLIC_PUBLISHABLE_KEY", ["NEXT_PUBLIC_PUBLISHABLE_KEY"])).toBe(false);
    expect(rejected("NEXT_PUBLIC_SITE_URL", [])).toBe(false);
  });

  test("only platform/config and instrumentation.ts read process.env", () => {
    const hits = sourceFiles(...PRODUCT)
      .filter((path) => path !== "instrumentation.ts" && !path.startsWith("platform/config/"))
      .filter((path) => otherEnvUse(readFileSync(path, "utf8")).length > 0);
    expect(hits).toEqual([]);
    expect(otherEnvUse("process.env.DATABASE_URL process.env.NODE_ENV")).toHaveLength(1);
  });
});
