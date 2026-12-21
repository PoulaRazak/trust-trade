import { afterEach, describe, expect, test, vi } from "vitest";

const CLOSED = "postgresql://USER:PASSWORD@127.0.0.1:1/DATABASE";

describe("unreachable store", () => {
  afterEach(() => vi.unstubAllEnvs());

  async function load() {
    vi.resetModules();
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("DATABASE_URL", CLOSED);
    return import("@/platform/db");
  }

  test("checkDatabase reports temporarily_unavailable within its timeout", async () => {
    const db = await load();
    const started = Date.now();
    expect(await db.checkDatabase()).toEqual({
      ok: false,
      error: { kind: "temporarily_unavailable" },
    });
    expect(Date.now() - started).toBeLessThan(5000);
    await db.closeSql();
  });

  test("withTransaction fails the same way and never runs the work", async () => {
    const db = await load();
    const work = vi.fn();
    await expect(db.withTransaction(work)).rejects.toMatchObject({
      kind: "temporarily_unavailable",
    });
    expect(work).not.toHaveBeenCalled();
    await db.closeSql();
  });
});
