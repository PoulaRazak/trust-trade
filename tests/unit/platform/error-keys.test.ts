// @vitest-environment node
import { describe, expect, test } from "vitest";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";
import { ERROR_KINDS, FIELD_CODES, fieldKeyFor, messageKeyFor } from "@/platform/errors";

const keys = [...ERROR_KINDS.map(messageKeyFor), ...FIELD_CODES.map(fieldKeyFor)];

const at = (dictionary: unknown, key: string) =>
  key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], dictionary);

describe.each([
  ["en", en],
  ["ar", ar],
])("%s dictionary", (_, dictionary) => {
  test.each(keys)("has %s", (key) => {
    expect(at(dictionary, key)).toEqual(expect.stringMatching(/\S/));
  });
});
