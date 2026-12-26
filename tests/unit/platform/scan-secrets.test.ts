// @vitest-environment node
import { describe, expect, test } from "vitest";
import { findValues, scanHistory, SECRET_SETTINGS } from "../../../scripts/lib/scan-secrets.mjs";

// Built at run time, so this file never trips the history scan itself.
const url = (password: string) => ["postgresql://app", `${password}@db.example.test/x`].join(":");
const keyHeader = ["-----BEGIN", "RSA PRIVATE KEY-----"].join(" ");
const jwt = ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxMjM0NSJ9", "c2lnbmF0dXJlMTIz"].join(".");
const diff = (line: string) => `diff --git a/config.ts b/config.ts\n+++ b/config.ts\n+${line}\n`;

describe("findValues", () => {
  const files = [
    { path: "a.js", content: "x='hunter2-password-value'" },
    { path: "b.js", content: "clean" },
  ];

  test("reports the file and the setting name, never the value", () => {
    const found = findValues(files, [{ name: "DATABASE_URL", value: "hunter2-password-value" }]);
    expect(found).toEqual([{ file: "a.js", pattern: "DATABASE_URL" }]);
    expect(JSON.stringify(found)).not.toContain("hunter2");
  });

  test("ignores unset and very short values", () => {
    expect(
      findValues(files, [
        { name: "A", value: undefined },
        { name: "B", value: "x=" },
      ]),
    ).toEqual([]);
  });
});

test("every secret setting is looked for in browser output", () => {
  expect(SECRET_SETTINGS).toEqual([
    "DATABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "ATTEMPT_HASH_KEY",
    "TT_SECRET_SENTINEL",
  ]);
});

describe("scanHistory", () => {
  test.each([
    ["private key", keyHeader],
    ["connection string with a password", url("s3cr3t")],
    ["token", jwt],
    ["Supabase secret key", ["sb", "secret", "a1b2c3d4e5f6g7h8i9"].join("_")],
  ])("finds a %s and names the file", (_, secret) => {
    const found = scanHistory(diff(secret));
    expect(found).toHaveLength(1);
    expect(found[0].file).toBe("config.ts");
    expect(JSON.stringify(found)).not.toContain(secret);
  });

  test("finds the sentinel", () => {
    expect(scanHistory(diff("abc sentinel-value-5521"), "sentinel-value-5521")).toHaveLength(1);
  });

  test("ignores the documented placeholder, but only that password", () => {
    expect(scanHistory(diff(url("PASSWORD")))).toEqual([]);
    expect(scanHistory(diff(url("PASSWORD1")))).toHaveLength(1);
  });
});
