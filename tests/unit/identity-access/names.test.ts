// @vitest-environment node
import { describe, expect, test } from "vitest";
import { isReservedName } from "@/modules/identity-access/application/names";

describe("official-looking names", () => {
  test.each([
    "Trust Trade", "trusttrade", "TRUST  TRADE", " Trust-Trade ", "ADMIN", "Ádmin", "support", "Moderator",
    "ＡＤＭＩＮ", "الإدارة", "الادارة", "الإِدَارَة", "ادمن", "أدمـــن", "الدعم الفني", "مشرف",
  ])("refuses %s", (name) => expect(isReservedName(name)).toBe(true));

  test.each(["Badminton", "Supporter Sam", "Admin Nasser", "مشرفة سارة", "Sara", "مدير الحسابات سامي", "T"])(
    "allows %s",
    (name) => expect(isReservedName(name)).toBe(false),
  );
});
