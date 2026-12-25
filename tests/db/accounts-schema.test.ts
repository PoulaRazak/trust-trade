import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { applyMigrations, createDatabase } from "./helpers";

const ROLES = ["anon", "authenticated", "service_role"];
let database: Awaited<ReturnType<typeof createDatabase>>;
let sql: Sql;

async function createAccount(metadata: Record<string, string> = {}) {
  const data = { display_name: "Sample", language: "en", ...metadata };
  const [{ id }] = await sql`insert into auth.users (raw_user_meta_data) values (${sql.json(data)}) returning id`;
  return id as string;
}

/** Runs as an API role, like a request through Supabase would. Always rolled back. */
async function as(role: string, userId: string | null, query: (tx: Sql) => Promise<unknown>) {
  const done = new Error("rollback");
  let result: unknown;
  await sql
    .begin(async (tx) => {
      if (userId) await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId })}, true)`;
      await tx.unsafe(`set local role ${role}`);
      result = await query(tx as unknown as Sql);
      throw done;
    })
    .catch((error) => {
      if (error !== done) throw error;
    });
  return result;
}

const DENIED = { code: "42501" };

describe("account tables", () => {
  beforeAll(async () => {
    database = await createDatabase();
    sql = database.sql;
    await applyMigrations(sql);
  });
  afterAll(() => database.drop());

  test("the trigger creates one profile and never takes a role from the person", async () => {
    const id = await createAccount({ display_name: "  سارة A ", language: "ar", role: "admin" });
    const rows = await sql`select display_name, language, role from public.user_profile where user_id = ${id}`;
    expect([...rows]).toEqual([{ display_name: "  سارة A ", language: "ar", role: "user" }]);
  });

  test.each([
    ["a short name", { display_name: "x" }],
    ["a long name", { display_name: "x".repeat(51) }],
    ["another language", { language: "fr" }],
  ])("%s stops the account from being created", async (_, metadata) => {
    const count = async () => (await sql`select count(*)::int as n from auth.users`)[0].n;
    const before = await count();
    await expect(createAccount(metadata as Record<string, string>)).rejects.toMatchObject({ code: "23514" });
    expect(await count()).toBe(before);
  });

  test("a role other than user is refused by the table itself", async () => {
    const id = await createAccount();
    await expect(
      sql`update public.user_profile set role = 'admin' where user_id = ${id}`,
    ).rejects.toMatchObject({ code: "23514" });
  });

  test("a person reads their own row and no other", async () => {
    const [a, b] = [await createAccount(), await createAccount()];
    const seen = (await as("authenticated", a, (tx) => tx`select user_id from public.user_profile`)) as {
      user_id: string;
    }[];
    expect(seen.map((row) => row.user_id)).toEqual([a]);
    expect(
      await as("authenticated", a, (tx) => tx`select 1 from public.user_profile where user_id = ${b}`),
    ).toHaveLength(0);
    expect(await as("authenticated", null, (tx) => tx`select 1 from public.user_profile`)).toHaveLength(0);
  });

  test.each(["anon", "service_role"])("%s can't read profiles", async (role) => {
    const id = await createAccount();
    await expect(as(role, id, (tx) => tx`select 1 from public.user_profile`)).rejects.toMatchObject(DENIED);
  });

  test.each(ROLES)("%s can't change a profile, not even their own", async (role) => {
    const id = await createAccount();
    for (const statement of [
      `update public.user_profile set role = 'user' where user_id = '${id}'`,
      `delete from public.user_profile where user_id = '${id}'`,
      `insert into public.user_profile (user_id, display_name, language) values ('${id}', 'xx', 'en')`,
    ]) {
      await expect(as(role, id, (tx) => tx.unsafe(statement))).rejects.toMatchObject(DENIED);
    }
  });

  test.each(ROLES)("%s can't use the internal schema", async (role) => {
    for (const statement of [
      "select 1 from internal.session_activity",
      "select 1 from internal.auth_attempt",
      "select internal.delete_expired_accounts()",
    ]) {
      await expect(as(role, null, (tx) => tx.unsafe(statement))).rejects.toMatchObject(DENIED);
    }
  });

  test("Row Level Security is on for all three tables, with one policy in total", async () => {
    const tables = await sql`select relname, relrowsecurity from pg_class
      where relname in ('user_profile', 'session_activity', 'auth_attempt') order by 1`;
    expect(tables.map((row) => [row.relname, row.relrowsecurity])).toEqual([
      ["auth_attempt", true],
      ["session_activity", true],
      ["user_profile", true],
    ]);
    const policies = await sql`select tablename, policyname, cmd from pg_policies`;
    expect([...policies]).toEqual([
      { tablename: "user_profile", policyname: "user_profile_select_own", cmd: "SELECT" },
    ]);
  });

  test("deleting an account deletes its profile and session activity", async () => {
    const id = await createAccount();
    await sql`insert into internal.session_activity (session_id, user_id) values (gen_random_uuid(), ${id})`;
    await sql`delete from auth.users where id = ${id}`;
    expect(await sql`select 1 from public.user_profile where user_id = ${id}`).toHaveLength(0);
    expect(await sql`select 1 from internal.session_activity where user_id = ${id}`).toHaveLength(0);
  });

  test("the clean-up keeps what is just inside each limit and removes what is past it", async () => {
    const age = (interval: string) => sql`now() - ${interval}::interval`;
    const account = async (interval: string, confirmed: boolean) => {
      const id = await createAccount();
      await sql`update auth.users set created_at = ${age(interval)},
        email_confirmed_at = ${confirmed ? sql`now()` : null} where id = ${id}`;
      return id;
    };
    const kept = await account("6 days 23 hours 59 minutes", false);
    const expired = await account("7 days", false);
    const confirmed = await account("400 days", true);
    for (const interval of ["23 hours 59 minutes", "24 hours"]) {
      await sql`insert into internal.auth_attempt (kind, key_hash, attempted_at) values ('sign_in', '\\x01', ${age(interval)})`;
    }
    for (const interval of ["29 days 23 hours", "30 days"]) {
      await sql`insert into internal.session_activity values (gen_random_uuid(), ${confirmed}, ${age(interval)})`;
    }

    await sql`select internal.delete_expired_accounts()`;

    const left = await sql`select id from auth.users where id in ${sql([kept, expired, confirmed])}`;
    expect(left.map((row) => row.id).sort()).toEqual([kept, confirmed].sort());
    expect(await sql`select 1 from internal.auth_attempt`).toHaveLength(1);
    expect(await sql`select 1 from internal.session_activity where user_id = ${confirmed}`).toHaveLength(1);
  });
});
