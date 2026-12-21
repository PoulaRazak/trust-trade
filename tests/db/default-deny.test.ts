import { describe, expect, test } from "vitest";
import { connect } from "./helpers";

const ROLES = ["anon", "authenticated", "service_role"];
const ROLLBACK = new Error("rollback");

// Runs against the local database itself, which carries the platform's own default grants;
// a freshly created database would pass without the baseline. Everything is rolled back.
describe("default deny", () => {
  test("a new table, sequence and function in public grant the API roles nothing", async () => {
    const sql = connect();
    try {
      await sql
        .begin(async (tx) => {
          await tx`create table public.throwaway (id serial primary key, note text)`;
          await tx`create function public.throwaway_fn() returns integer language sql as 'select 1'`;

          const [{ rowsecurity }] = await tx`select rowsecurity from pg_tables
            where schemaname = 'public' and tablename = 'throwaway'`;
          expect(rowsecurity).toBe(true);

          for (const role of ROLES) {
            const [access] = await tx`select
              has_table_privilege(${role}, 'public.throwaway', 'select') as "select",
              has_table_privilege(${role}, 'public.throwaway', 'insert') as "insert",
              has_table_privilege(${role}, 'public.throwaway', 'update') as "update",
              has_table_privilege(${role}, 'public.throwaway', 'delete') as "delete",
              has_sequence_privilege(${role}, 'public.throwaway_id_seq', 'usage') as sequence,
              has_function_privilege(${role}, 'public.throwaway_fn()', 'execute') as function`;
            expect({ role, ...access }).toEqual({
              role,
              select: false,
              insert: false,
              update: false,
              delete: false,
              sequence: false,
              function: false,
            });
          }
          throw ROLLBACK;
        })
        .catch((error) => {
          if (error !== ROLLBACK) throw error;
        });
    } finally {
      await sql.end();
    }
  });
});
