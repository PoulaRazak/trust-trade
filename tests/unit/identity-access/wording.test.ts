// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";

// FR-024: confirming an address says nothing about who the person is.
const FORBIDDEN = /verif(y|ied)|موث[ّ]?ق|موثوق|تم التحقق/i;

test.each([
  ["Arabic texts", JSON.stringify(ar.account)],
  ["English texts", JSON.stringify(en.account)],
  ...readdirSync("supabase/templates").map((name) => [name, readFileSync(`supabase/templates/${name}`, "utf8")]),
  ["the email subjects", readFileSync("supabase/config.toml", "utf8").match(/^subject = .+$/gm)!.join("\n")],
])("%s never suggest that a person was checked", (_, text) => {
  expect(text).not.toMatch(FORBIDDEN);
});
