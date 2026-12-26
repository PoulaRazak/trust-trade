// @vitest-environment node
import { describe, expect, test } from "vitest";
import {
  AppError,
  ERROR_KINDS,
  FIELD_CODES,
  fieldKeyFor,
  logLevelFor,
  messageKeyFor,
  statusFor,
  toAppError,
  toPublicError,
} from "@/platform/errors";

const table = [
  ["invalid_input", "errors.invalidInput", 400, "warn"],
  ["not_signed_in", "errors.notSignedIn", 401, "info"],
  ["not_allowed", "errors.notAllowed", 403, "warn"],
  ["not_found", "errors.notFound", 404, "info"],
  ["conflict", "errors.conflict", 409, "info"],
  ["temporarily_unavailable", "errors.temporarilyUnavailable", 503, "error"],
  ["unexpected", "errors.unexpected", 500, "error"],
] as const;

describe("error core", () => {
  test("has exactly the seven kinds", () => {
    expect([...ERROR_KINDS]).toEqual(table.map(([kind]) => kind));
  });

  test.each(table)("%s maps to its key, status and log level", (kind, key, status, level) => {
    expect(messageKeyFor(kind)).toBe(key);
    expect(statusFor(kind)).toBe(status);
    expect(logLevelFor(kind)).toBe(level);
  });

  test("field codes map to camelCase validation keys", () => {
    expect(FIELD_CODES.map(fieldKeyFor)).toEqual([
      "forms.validation.required",
      "forms.validation.tooShort",
      "forms.validation.tooLong",
      "forms.validation.invalidFormat",
      "forms.validation.invalidOption",
      "forms.validation.reserved",
      "forms.validation.alreadyUsed",
      "forms.validation.sameAsCurrent",
    ]);
  });

  test("toAppError passes an AppError through and turns anything else into unexpected", () => {
    const known = new AppError("conflict");
    expect(toAppError(known)).toBe(known);
    for (const value of [new Error("boom"), "boom", null, undefined, { kind: "conflict" }]) {
      expect(toAppError(value).kind).toBe("unexpected");
    }
  });

  test("toPublicError keeps only the kind and field codes", () => {
    const error = new AppError("invalid_input", { fieldErrors: { name: "required" } });
    expect(toPublicError(error)).toEqual({
      kind: "invalid_input",
      fieldErrors: { name: "required" },
    });
    expect(toPublicError(new AppError("not_found"))).toEqual({ kind: "not_found" });
  });

  test("no internal detail reaches the public error or the message key", () => {
    const secrets = [
      "SELECT * FROM private_table",
      "provider said: invalid api key",
      "user_8f3a91",
      "at Object.query (db.ts:12:3)",
    ];
    const cause = Object.assign(new Error(`${secrets[0]} ${secrets[1]}`), {
      stack: secrets[3],
      id: secrets[2],
    });
    for (const error of [toAppError(cause), new AppError("not_allowed", { cause })]) {
      const serialised = [
        JSON.stringify(toPublicError(error)),
        JSON.stringify(error),
        messageKeyFor(error.kind),
      ].join("\n");
      for (const secret of secrets) expect(serialised).not.toContain(secret);
    }
  });
});
