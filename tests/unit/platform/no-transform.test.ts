// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sourceFiles } from "./source-files";

// Calls that change input, and object schemas that silently drop unknown keys.
const CHANGES_INPUT =
  /\.(trim|transform|catch|default|toLowerCase|toUpperCase|overwrite|preprocess)\(|\bz\.(coerce\b|object\(|looseObject\()/;
const ALLOWED = /\/\/ allow-transform: \S/;

function violations(path: string) {
  const content = readFileSync(path, "utf8");
  if (!/from ["']zod["']/.test(content)) return [];
  return content
    .split("\n")
    .flatMap((line, index) =>
      CHANGES_INPUT.test(line) && !ALLOWED.test(line) ? [`${path}:${index + 1}`] : [],
    );
}

describe("schemas never rewrite input", () => {
  test("no forbidden call under modules/ and platform/", () => {
    expect(sourceFiles("modules", "platform").flatMap(violations)).toEqual([]);
  });

  test("the scan finds one in the fixture", () => {
    expect(violations("tests/fixtures/transform/bad-schema.ts")).toEqual([
      "tests/fixtures/transform/bad-schema.ts:4",
    ]);
  });
});
