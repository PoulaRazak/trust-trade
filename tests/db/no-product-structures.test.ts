import { describe, expect, test } from "vitest";
import { ALLOWED_TABLES } from "./allowed-tables";
import { applyMigrations, createDatabase } from "./helpers";

const FORBIDDEN = /trust_score|composite|overall_score|identity_verif|kyc|national_id/i;

describe("no product structures", () => {
  test("public holds only allowed tables and no score or identity names", async () => {
    const database = await createDatabase();
    try {
      await applyMigrations(database.sql);
      const tables = await database.sql`select tablename from pg_tables where schemaname = 'public'`;
      expect(tables.map((row) => row.tablename).filter((name) => !ALLOWED_TABLES.includes(name)))
        .toEqual([]);

      const names = await database.sql`
        select table_name as name from information_schema.tables where table_schema = 'public'
        union all
        select column_name from information_schema.columns where table_schema = 'public'
        union all
        select indexname from pg_indexes where schemaname = 'public'`;
      expect(names.map((row) => row.name).filter((name) => FORBIDDEN.test(name))).toEqual([]);
    } finally {
      await database.drop();
    }
  });
});
