// @vitest-environment node
import { describe, expect, test } from "vitest";
import { normalizeEmail } from "@/modules/identity-access/application/normalize-email";
import { newPasswordInput, resetRequestInput, signUpInput, tokenInput } from "@/modules/identity-access/contracts/input";
import { parseInput } from "@/platform/validation";

const valid = { displayName: "Sara", email: "sara@example.test", password: "long enough" };
const errors = (change: Record<string, unknown>) => {
  const result = parseInput(signUpInput, { ...valid, ...change });
  return result.ok ? null : result.error.fieldErrors;
};

describe("sign-up input", () => {
  test.each([
    ["two characters", "أب"],
    ["fifty characters", "س".repeat(50)],
    ["fifty emoji", "🙂".repeat(50)],
    ["mixed text with spaces", "  Sara سارة  "],
    ["markup, kept as text", "<b>Sara</b>"],
  ])("accepts a name with %s", (_, displayName) => expect(errors({ displayName })).toBeNull());

  test.each([
    ["one character", "x", "too_short"],
    ["only spaces", "     ", "too_short"],
    ["fifty-one characters", "x".repeat(51), "too_long"],
    ["a line break", "Sa\nra", "invalid_format"],
    ["a direction-changing mark", "Sara\u202Enimda", "invalid_format"],
    ["a zero-width space", "Ad\u200Bmin", "invalid_format"],
    ["no value", undefined, "required"],
  ])("refuses a name with %s", (_, displayName, code) =>
    expect(errors({ displayName })).toEqual({ displayName: code }));

  test.each([
    ["not-an-address", "invalid_format"],
    ["a b@example.test", "invalid_format"],
    [`${"a".repeat(243)}@example.test`, "too_long"],
    [undefined, "required"],
  ])("refuses the address %s", (email, code) => expect(errors({ email })).toEqual({ email: code }));

  test("accepts spaces around an address, and one account covers every spelling", () => {
    expect(errors({ email: "  Sara@Example.TEST " })).toBeNull();
    expect(normalizeEmail("  Sara@Example.TEST ")).toBe("sara@example.test");
  });

  test.each([
    ["7 characters", "1234567", "too_short"],
    ["73 bytes", "x".repeat(73), "too_long"],
    ["37 Arabic letters, 74 bytes", "س".repeat(37), "too_long"],
  ])("refuses a password of %s", (_, password, code) =>
    expect(errors({ password })).toEqual({ password: code }));

  test.each([["8 characters", "12345678"], ["72 bytes", "x".repeat(72)], ["36 Arabic letters", "س".repeat(36)], ["spaces", "  a  b  c "]])(
    "accepts a password of %s",
    (_, password) => expect(errors({ password })).toBeNull(),
  );

  test("returns every value exactly as entered and refuses extra fields", () => {
    const input = { displayName: "  Sara ", email: " Sara@Example.test ", password: "  pass word  " };
    expect(parseInput(signUpInput, input)).toEqual({ ok: true, data: input });
    expect(errors({ role: "admin" })).not.toBeNull();
  });

  test.each(["", "a b", "../x", "x".repeat(201)])("refuses the link token %j", (tokenHash) =>
    expect(parseInput(tokenInput, { tokenHash }).ok).toBe(false));
});

describe("password reset input", () => {
  test.each([
    ["7 characters", "1234567", "too_short"],
    ["73 bytes", "x".repeat(73), "too_long"],
    ["no value", undefined, "required"],
  ])("refuses a new password of %s, as at sign-up", (_, password, code) =>
    expect(parseInput(newPasswordInput, { password })).toMatchObject({ error: { fieldErrors: { password: code } } }));

  test("keeps the new password exactly as entered", () => {
    const input = { password: "  كلمة word  " };
    expect(parseInput(newPasswordInput, input)).toEqual({ ok: true, data: input });
  });

  test.each([["not-an-address", "invalid_format"], [undefined, "required"]])("refuses the address %s", (email, code) =>
    expect(parseInput(resetRequestInput, { email })).toMatchObject({ error: { fieldErrors: { email: code } } }));
});
