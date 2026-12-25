// @vitest-environment node
import { describe, expect, test } from "vitest";
import { mapProviderError } from "@/modules/identity-access/data/provider-errors";
import { toPublicError } from "@/platform/errors";

describe("sign-in service errors", () => {
  test.each([
    ["no connection", { name: "AuthRetryableFetchError", status: 0 }, "temporarily_unavailable"],
    ["gateway failure", { status: 502 }, "temporarily_unavailable"],
    ["rate limit", { status: 429, code: "over_request_rate_limit" }, "temporarily_unavailable"],
    ["a new code", { status: 400, code: "something_new" }, "unexpected"],
    ["its own failure", { status: 500, code: "unexpected_failure" }, "unexpected"],
    ["nothing", undefined, "unexpected"],
  ])("%s", (_, error, kind) => expect(mapProviderError(error).kind).toBe(kind));

  test("no provider message passes through", () => {
    const error = mapProviderError({ status: 400, message: "provider detail" });
    expect(JSON.stringify([error, toPublicError(error)])).not.toContain("provider detail");
  });
});
