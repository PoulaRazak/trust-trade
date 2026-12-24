// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sourceFiles } from "./source-files";

// Calls that change input, and object schemas that silently drop unknown keys.
const CHANGES_INPUT =
  /\.\s*(trim|transform|catch|default|toLowerCase|toUpperCase|overwrite|preprocess)\s*\(|\bz\s*\.\s*(coerce\b|(object|looseObject)\s*\()/g;
const ALLOWED = /\/\/ allow-transform: \S/;

/** Line numbers of forbidden calls, which may be spread over several lines. */
function forbiddenLines(content: string) {
  const lines = content.split("\n");
  const found = [...content.matchAll(CHANGES_INPUT)]
    .map((match) => content.slice(0, match.index).split("\n").length)
    .filter((line) => !ALLOWED.test(lines[line - 1]));
  return [...new Set(found)];
}

function violations(path: string) {
  const content = readFileSync(path, "utf8");
  if (!/from ["']zod["']/.test(content)) return [];
  return forbiddenLines(content).map((line) => `${path}:${line}`);
}

describe("schemas never rewrite input", () => {
  test("no forbidden call under modules/ and platform/", () => {
    expect(sourceFiles("modules", "platform").flatMap(violations)).toEqual([]);
  });

  test("spacing and line breaks do not hide a call", () => {
    expect(forbiddenLines("z.string().trim ()")).toEqual([1]);
    expect(forbiddenLines("z\n  .string()\n  .trim\n  ()")).toEqual([3]);
    expect(forbiddenLines("z.string().trim() // allow-transform: a slug")).toEqual([]);
  });

  test("the scan finds one in the fixture", () => {
    expect(violations("tests/fixtures/transform/bad-schema.ts")).toEqual([
      "tests/fixtures/transform/bad-schema.ts:4",
    ]);
  });
});
