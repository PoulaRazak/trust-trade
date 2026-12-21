// @vitest-environment node
import { ESLint } from "eslint";
import { describe, expect, test } from "vitest";
import { layerConfigs } from "../../../eslint.config.mjs";
import { ALLOWED, FORBIDDEN } from "../../fixtures/layers/cases";

const RULES = ["no-restricted-imports", "@typescript-eslint/no-restricted-imports"];
const eslint = new ESLint();

async function restricted(file: string, specifier: string, linter = eslint) {
  const [result] = await linter.lintText(`import * as used from "${specifier}";\nused;\n`, {
    filePath: file,
  });
  return result.messages.filter((message) => RULES.includes(message.ruleId ?? ""));
}

describe("layer rules", () => {
  test.each(FORBIDDEN)("%s may not import %s", async (file, specifier) => {
    const messages = await restricted(file, specifier);
    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain(specifier);
  }, 30_000);

  test.each(ALLOWED)("%s may import %s", async (file, specifier) => {
    expect(await restricted(file, specifier)).toEqual([]);
  }, 30_000);

  test("analyzer independence is one more row", async () => {
    const linter = new ESLint({
      overrideConfig: layerConfigs([
        {
          files: ["modules/analyzer-groups/**"],
          rule: "@typescript-eslint/no-restricted-imports",
          deny: ["^@/modules/analyzer-reviews/"],
          message: "Analyzer modules must not import each other.",
        },
      ]),
    });
    const file = "modules/analyzer-groups/application/a.ts";
    const specifier = "@/modules/analyzer-reviews/contracts/result";
    expect(await restricted(file, specifier)).toEqual([]);
    expect(await restricted(file, specifier, linter)).toHaveLength(1);
    // The base layer rules stay in force beside it.
    expect(await restricted(file, "@/platform/db", linter)).toHaveLength(1);
  }, 30_000);
});
