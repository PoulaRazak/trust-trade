// @vitest-environment node
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { parseInput } from "@/platform/validation";

const schema = z.object({
  name: z.string().min(2).max(10),
  slug: z.string().regex(/^[a-z]+$/),
  kind: z.enum(["a", "b"]),
});
const valid = { name: " <b>x</b> ", slug: "abc", kind: "a" };

const fieldsOf = (raw: unknown) => {
  const result = parseInput(schema, raw);
  if (result.ok) throw new Error("expected a failure");
  expect(result.error.kind).toBe("invalid_input");
  return result.error.fieldErrors;
};

describe("parseInput", () => {
  test("returns text exactly as given", () => {
    expect(parseInput(schema, valid)).toEqual({ ok: true, data: valid });
  });

  test.each([
    [{ ...valid, name: undefined }, { name: "required" }],
    [{ ...valid, kind: undefined }, { kind: "required" }],
    [{ ...valid, name: "x" }, { name: "too_short" }],
    [{ ...valid, name: "x".repeat(11) }, { name: "too_long" }],
    [{ ...valid, slug: "A B" }, { slug: "invalid_format" }],
    [{ ...valid, name: 5 }, { name: "invalid_format" }],
    [{ ...valid, kind: "c" }, { kind: "invalid_option" }],
  ])("maps %j to %j", (raw, expected) => {
    expect(fieldsOf(raw)).toEqual(expected);
  });

  test("rejects extra keys without repeating their name or value", () => {
    const fields = fieldsOf({ ...valid, "evil-key": "evil-value" });
    expect(fields).toEqual({ _root: "invalid_format" });
    expect(JSON.stringify(fields)).not.toContain("evil");
  });

  test("never echoes a rejected value", () => {
    const result = parseInput(schema, { ...valid, slug: "REJECTED VALUE" });
    expect(JSON.stringify(result)).not.toContain("REJECTED");
  });

  test("names nested fields by path", () => {
    const nested = z.object({ items: z.array(z.strictObject({ title: z.string() })) });
    const result = parseInput(nested, { items: [{}] });
    expect(!result.ok && result.error.fieldErrors).toEqual({ "items.0.title": "required" });
  });

  test("reports a rejected record key on the record, without repeating it", () => {
    const record = z.record(z.string().regex(/^[a-z]+$/), z.string());
    const raw = { "REJECTED VALUE": "ok" };
    const root = parseInput(record, raw);
    expect(!root.ok && root.error.fieldErrors).toEqual({ _root: "invalid_format" });
    const nested = parseInput(z.object({ tags: record }), { tags: raw });
    expect(!nested.ok && nested.error.fieldErrors).toEqual({ tags: "invalid_format" });
  });

  test("keeps an error on a field named __proto__", () => {
    const refined = z.string().refine(() => false, { path: ["__proto__"] });
    const result = parseInput(refined, "x");
    expect(!result.ok && Object.keys(result.error.fieldErrors ?? {})).toEqual(["__proto__"]);
  });

  test("handles a missing body", () => {
    expect(fieldsOf(undefined)).toEqual({ _root: "required" });
  });
});
