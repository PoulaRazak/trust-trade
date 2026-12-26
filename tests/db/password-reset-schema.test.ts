import type { Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { applyMigrations, createDatabase } from "./helpers";

let database: Awaited<ReturnType<typeof createDatabase>>;
let sql: Sql;
let id: string;
let other: string;

async function createAccount() {
  const data = { display_name: "Sample", language: "en" };
  const [row] = await sql`insert into auth.users (raw_user_meta_data, encrypted_password)
    values (${sql.json(data)}, 'first') returning id`;
  for (let n = 0; n < 2; n++) {
    await sql`insert into internal.session_activity (session_id, user_id) values (gen_random_uuid(), ${row.id})`;
  }
  return row.id as string;
}
const sessions = async (user: string) =>
  (await sql`select 1 from internal.session_activity where user_id = ${user}`).length;

describe("password reset structures", () => {
  beforeAll(async () => {
    database = await createDatabase();
    sql = database.sql;
    await applyMigrations(sql);
  });
  beforeEach(async () => {
    id = await createAccount();
    other = await createAccount();
  });
  afterAll(() => database.drop());

  test("a new password ends every session of that account and of no other", async () => {
    await sql`update auth.users set encrypted_password = 'second' where id = ${id}`;
    expect(await sessions(id)).toBe(0);
    expect(await sessions(other)).toBe(2);
  });

  test("other changes, and saving the same value again, end none", async () => {
    await sql`update auth.users set encrypted_password = 'first', recovery_token = 'x' where id = ${id}`;
    await sql`update auth.users set email = ${`${id}@example.test`} where id = ${id}`;
    expect(await sessions(id)).toBe(2);
  });

  test("a change that is rolled back ends none", async () => {
    const stop = new Error("rollback");
    await sql
      .begin(async (tx) => {
        await tx`update auth.users set encrypted_password = 'second' where id = ${id}`;
        throw stop;
      })
      .catch((error) => expect(error).toBe(stop));
    expect(await sessions(id)).toBe(2);
  });

  test("no API role may run the function, and its search path is empty", async () => {
    const [found] = await sql`select prosecdef, proconfig,
      has_function_privilege('anon', oid, 'execute') or has_function_privilege('authenticated', oid, 'execute')
        or has_function_privilege('service_role', oid, 'execute') as allowed
      from pg_proc where proname = 'end_sessions_on_password_change'`;
    expect(found).toEqual({ prosecdef: true, proconfig: ['search_path=""'], allowed: false });
  });

  test("the new kinds are accepted, an unknown one is refused, and the hourly job removes them", async () => {
    const add = (kind: string, age: string) =>
      sql`insert into internal.auth_attempt (kind, key_hash, attempted_at)
        values (${kind}, '\\x01', now() - ${age}::interval)`;
    for (const kind of ["reset_address", "reset_source"]) {
      await add(kind, "22 hours");
      await add(kind, "23 hours");
    }
    await expect(add("other", "0")).rejects.toMatchObject({ code: "23514" });
    await sql`select internal.delete_expired_accounts()`;
    expect(await sql`select 1 from internal.auth_attempt`).toHaveLength(2);
  });
});
