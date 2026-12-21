// @vitest-environment node
import { describe, expect, test } from "vitest";
import { mapDbError } from "@/platform/db/errors";
import { AppError, toPublicError } from "@/platform/errors";

const failure = (code: string) =>
  Object.assign(new Error("password authentication failed for user secret_user"), { code });

describe("mapDbError", () => {
  test.each([
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "ENOTFOUND",
    "EAI_AGAIN",
    "EHOSTUNREACH",
    "ENETUNREACH",
    "CONNECT_TIMEOUT",
    "CONNECTION_CLOSED",
    "CONNECTION_ENDED",
    "CONNECTION_DESTROYED",
    "08000",
    "08006",
    "57P01",
    "53300",
  ])("%s is temporarily_unavailable", (code) => {
    expect(mapDbError(failure(code)).kind).toBe("temporarily_unavailable");
  });

  test("a unique violation is a conflict", () => {
    expect(mapDbError(failure("23505")).kind).toBe("conflict");
  });

  test.each([failure("42601"), new Error("no code"), "text", null])("%s is unexpected", (error) => {
    expect(mapDbError(error).kind).toBe("unexpected");
  });

  test("an AppError passes through", () => {
    const error = new AppError("not_found");
    expect(mapDbError(error)).toBe(error);
  });

  test("the driver's message never reaches the public error", () => {
    expect(JSON.stringify(toPublicError(mapDbError(failure("08006"))))).not.toContain("secret_user");
  });
});
