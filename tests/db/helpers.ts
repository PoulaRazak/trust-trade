import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres, { type Sql } from "postgres";

const MIGRATIONS = "supabase/migrations";

function fromCli() {
  const status = execSync("npx --no-install supabase status -o env", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const url = status.match(/^DB_URL="?([^"\r\n]+)"?/m)?.[1];
  if (!url) throw new Error("No local database. Run `npm run db:start` first.");
  return url;
}

let url: string | undefined;

/** The local database only. Never written anywhere. */
export function databaseUrl() {
  if (url) return url;
  const candidate = process.env.DATABASE_URL || fromCli();
  const { hostname } = new URL(candidate);
  const appEnv = process.env.APP_ENV;
  // Database tests create and drop databases, so they must never reach a shared store.
  if (!["localhost", "127.0.0.1"].includes(hostname) || (appEnv && appEnv !== "local")) {
    throw new Error("Database tests run against the local database only.");
  }
  return (url = candidate);
}

export function connect(database?: string): Sql {
  const target = new URL(databaseUrl());
  if (database) target.pathname = `/${database}`;
  return postgres(target.toString(), { max: 1, onnotice: () => {} });
}

/**
 * The parts of Supabase's `auth` schema that migrations use. An empty database has none.
 * Only for the temporary databases below: the local database holds the real schema.
 */
const AUTH_STUB = `
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_user_meta_data jsonb,
    encrypted_password text,
    recovery_token text,
    recovery_sent_at timestamptz,
    email_confirmed_at timestamptz,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
  $$;`;

export async function createDatabase() {
  const name = `tt_test_${randomUUID().replace(/-/g, "")}`;
  const admin = connect();
  await admin`create database ${admin(name)}`;
  await admin.end();

  const sql = connect(name);
  await sql.unsafe(AUTH_STUB);
  const target = new URL(databaseUrl());
  target.pathname = `/${name}`;
  return {
    sql,
    url: target.toString(),
    async drop() {
      await sql.end();
      const again = connect();
      await again`drop database if exists ${again(name)} with (force)`;
      await again.end();
    },
  };
}

export const migrationFiles = () =>
  readdirSync(MIGRATIONS)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => join(MIGRATIONS, name));

/** Runs one file as a single simple query, so its own begin and commit apply. */
export async function applyFile(sql: Sql, path: string) {
  try {
    await sql.unsafe(readFileSync(path, "utf8"));
  } catch (error) {
    await sql.unsafe("rollback");
    throw new Error(`${path}: ${(error as Error).message}`, { cause: error });
  }
}

export async function applyMigrations(sql: Sql) {
  for (const path of migrationFiles()) await applyFile(sql, path);
}

/** A stable summary of the structure, comparable between databases. */
export async function fingerprint(sql: Sql) {
  const skip = sql`('pg_catalog', 'information_schema', 'pg_toast')`;
  const queries = {
    schemas: sql`select nspname, nspacl::text from pg_namespace
      where nspname not like 'pg\\_%' and nspname <> 'information_schema' order by 1`,
    tables: sql`select schemaname, tablename, rowsecurity from pg_tables
      where schemaname not in ${skip} order by 1, 2`,
    columns: sql`select table_schema, table_name, column_name, data_type, is_nullable, column_default
      from information_schema.columns where table_schema not in ${skip} order by 1, 2, 3`,
    constraints: sql`select n.nspname, c.conname, pg_get_constraintdef(c.oid) as definition
      from pg_constraint c join pg_namespace n on n.oid = c.connamespace
      where n.nspname not in ${skip} order by 1, 2, 3`,
    indexes: sql`select schemaname, indexname, indexdef from pg_indexes
      where schemaname not in ${skip} order by 1, 2`,
    policies: sql`select schemaname, tablename, policyname, roles::text, cmd, qual, with_check
      from pg_policies order by 1, 2, 3`,
    privileges: sql`select table_schema, table_name, grantee, privilege_type
      from information_schema.role_table_grants where table_schema not in ${skip} order by 1, 2, 3, 4`,
    defaultPrivileges: sql`select pg_get_userbyid(d.defaclrole) as owner, n.nspname, d.defaclobjtype,
      d.defaclacl::text from pg_default_acl d left join pg_namespace n on n.oid = d.defaclnamespace
      order by 1, 2, 3`,
    functions: sql`select n.nspname, p.proname, pg_get_functiondef(p.oid) as definition
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname not in ${skip} and p.prokind = 'f' order by 1, 2, 3`,
    relationAccess: sql`select n.nspname, c.relname, c.relkind::text, c.relacl::text,
      c.relforcerowsecurity, pg_get_userbyid(c.relowner) as owner
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname not in ${skip} and c.relkind in ('r', 'p', 'v', 'm', 'S') order by 1, 2`,
    functionAccess: sql`select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args,
      p.proacl::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname not in ${skip} order by 1, 2, 3`,
    extensions: sql`select extname from pg_extension order by 1`,
    triggers: sql`select c.relname, t.tgname, pg_get_triggerdef(t.oid) as definition
      from pg_trigger t join pg_class c on c.oid = t.tgrelid where not t.tgisinternal order by 1, 2`,
    eventTriggers: sql`select evtname, evtevent, evtenabled, evttags::text
      from pg_event_trigger order by 1`,
  };
  const result: Record<string, unknown[]> = {};
  for (const [name, query] of Object.entries(queries)) result[name] = [...(await query)];
  return result;
}
