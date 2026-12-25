// @vitest-environment node
import { describe, expect, test } from "vitest";
import { can } from "@/modules/identity-access/application/can";
import type { CurrentUser } from "@/modules/identity-access/contracts";

const user: CurrentUser = { id: "a", role: "user" };

describe("can", () => {
  test("a user may read their own account", () =>
    expect(can(user, "account.read", { ownerId: "a" })).toBe(true));

  test.each([
    ["a visitor", null, "account.read", "a"],
    ["another user", user, "account.read", "b"],
    ["an unknown action", user, "account.delete", "a"],
    ["a name from the object prototype", user, "constructor", "a"],
    ["an unknown role", { id: "a", role: "admin" } as unknown as CurrentUser, "account.read", "a"],
  ])("%s is refused", (_, actor, action, ownerId) =>
    expect(can(actor, action, { ownerId })).toBe(false));
});
