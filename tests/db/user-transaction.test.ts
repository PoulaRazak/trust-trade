import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { applyMigrations, createDatabase } from "./helpers";

let database: Awaited<ReturnType<typeof createDatabase>>;
let db: typeof import("@/platform/db");
const ids: string[] = [];

describe("withUserTransaction", () => {
  beforeAll(async () => {
    database = await createDatabase();
    await applyMigrations(database.sql);
    for (const name of ["First", "Second"]) {
      const data = database.sql.json({ display_name: name, language: "en" });
      const [{ id }] = await database.sql`insert into auth.users (raw_user_meta_data) values (${data}) returning id`;
      ids.push(id);
    }
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("DATABASE_URL", database.url);
    db = await import("@/platform/db");
  });
  afterAll(async () => {
    await db?.closeSql();
    await database.drop();
    vi.unstubAllEnvs();
  });

  test("row policies apply inside, and the next query is not affected", async () => {
    const names = await db.withUserTransaction(ids[0], (tx) => tx`select display_name from public.user_profile`);
    expect(names.map((row) => row.display_name)).toEqual(["First"]);
    const [after] = await db.getSql()`select current_user as role, current_setting('request.jwt.claims', true) as claims`;
    expect(after.role).toBe("postgres");
    expect(after.claims || "").toBe("");
    expect(await db.getSql()`select 1 from public.user_profile`).toHaveLength(2);
  });

  test("a write is refused and a throw rolls back to the owner role", async () => {
    await expect(
      db.withUserTransaction(ids[0], (tx) => tx`update public.user_profile set display_name = 'Changed'`),
    ).rejects.toMatchObject({ kind: "unexpected" });
    const [{ role }] = await db.getSql()`select current_user as role`;
    expect(role).toBe("postgres");
  });

  test("something that is not an account id is refused", async () => {
    await expect(db.withUserTransaction("x", async () => 1)).rejects.toMatchObject({ kind: "unexpected" });
  });
});
