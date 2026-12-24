import { describe, expect, test, vi } from "vitest";
import { createDatabase } from "./helpers";

describe("withTransaction", () => {
  test("commits on success and rolls back everything on a throw", async () => {
    const database = await createDatabase();
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("DATABASE_URL", database.url);
    let db: typeof import("@/platform/db") | undefined;
    try {
      db = await import("@/platform/db");
      await database.sql`create table public.work (id integer)`;

      await db.withTransaction(async (tx) => {
        await tx`insert into public.work values (1)`;
      });
      await expect(
        db.withTransaction(async (tx) => {
          await tx`insert into public.work values (2)`;
          throw new Error("stop");
        }),
      ).rejects.toMatchObject({ kind: "unexpected" });

      const rows = await database.sql`select id from public.work`;
      expect(rows.map((row) => row.id)).toEqual([1]);
      expect(await db.checkDatabase()).toEqual({ ok: true, data: undefined });
    } finally {
      await db?.closeSql();
      await database.drop();
      vi.unstubAllEnvs();
    }
  });
});
