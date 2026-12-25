import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { admin, cleanUp, nextHeaders, useLocalStack } from "./account-helpers";

vi.mock("next/headers", () => nextHeaders);
let begin: typeof import("@/modules/identity-access/data/attempts").beginAttempt;

const later = (interval: string) =>
  admin`update internal.auth_attempt set attempted_at = attempted_at - ${interval}::interval`;
const stored = async () => (await admin`select count(*)::int as n from internal.auth_attempt`)[0].n;

describe("attempt limits", () => {
  beforeAll(async () => {
    useLocalStack();
    begin = (await import("@/modules/identity-access/data/attempts")).beginAttempt;
    await cleanUp();
  });
  afterEach(cleanUp);
  afterAll(async () => {
    await (await import("@/platform/db")).closeSql();
    await admin.end();
  });

  test("five sign-in failures, then a wait that ends by itself", async () => {
    for (let n = 0; n < 5; n++) expect(await begin("sign_in", ["a", "s"]), `attempt ${n + 1}`).not.toBeNull();
    expect(await begin("sign_in", ["a", "s"])).toBeNull();
    expect(await stored()).toBe(5);
    expect(await begin("sign_in", ["a", "another place"])).not.toBeNull();
    expect(await begin("sign_in", ["b", "s"])).not.toBeNull();
    await later("14 minutes 55 seconds");
    expect(await begin("sign_in", ["a", "s"])).toBeNull();
    await later("6 seconds");
    expect(await begin("sign_in", ["a", "s"])).not.toBeNull();
  });

  test("failures spread over more than 15 minutes don't block", async () => {
    for (let n = 0; n < 6; n++) {
      expect(await begin("sign_in", ["a", "s"])).not.toBeNull();
      await later("4 minutes");
    }
  });

  test("twenty attempts at once let only five through", async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => begin("sign_in", ["a", "s"])));
    expect(results.filter(Boolean)).toHaveLength(5);
  });

  test("an undone attempt does not count", async () => {
    for (let n = 0; n < 8; n++) await (await begin("sign_in", ["a", "s"]))!.undo();
    expect(await stored()).toBe(0);
  });

  test("one confirmation email a minute and five an hour", async () => {
    for (let n = 0; n < 5; n++) {
      expect(await begin("confirmation_email", ["a"])).not.toBeNull();
      expect(await begin("confirmation_email", ["a"])).toBeNull();
      await later("61 seconds");
    }
    expect(await begin("confirmation_email", ["a"])).toBeNull();
    await later("56 minutes");
    expect(await begin("confirmation_email", ["a"])).not.toBeNull();
  });

  test("ten sign-ups an hour from one source", async () => {
    for (let n = 0; n < 10; n++) expect(await begin("sign_up", ["s"])).not.toBeNull();
    expect(await begin("sign_up", ["s"])).toBeNull();
    await later("60 minutes");
    expect(await begin("sign_up", ["s"])).not.toBeNull();
  });
});
