// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

function files(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap((name) => files(join(path, name)));
}

const FORBIDDEN = {
  "an email address outside @example.test": /[\w.+-]+@(?!example\.test(?![\w.-]*[\w-]))[\w-]+(\.[\w-]+)+/,
  "a phone number": /(?<![\w-])\+?\d(?:[ ().-]?\d){8,14}(?![\w-])/,
  "a connection string with a password": /postgres(ql)?:\/\/[^\s:/@]+:[^\s@]+@/,
};

describe("seed and fixture data is synthetic", () => {
  test("only the exact domain example.test is allowed", () => {
    const email = FORBIDDEN["an email address outside @example.test"];
    for (const text of ["person@example.test", "Write to person@example.test."]) {
      expect(email.test(text), text).toBe(false);
    }
    for (const domain of ["example.test.com", "example.test-site.org", "example.org"]) {
      expect(email.test(`person@${domain}`), domain).toBe(true);
    }
  });

  test.each(["supabase/seed.sql", ...files("tests/fixtures")])("%s", (path) => {
    const content = readFileSync(path, "utf8");
    for (const [name, pattern] of Object.entries(FORBIDDEN)) {
      expect(pattern.test(content), name).toBe(false);
    }
  });
});
