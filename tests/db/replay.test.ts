import { describe, expect, test } from "vitest";
import { ALLOWED_PRIVATE_TABLES, ALLOWED_TABLES } from "./allowed-tables";
import { applyMigrations, createDatabase, fingerprint, migrationFiles } from "./helpers";

describe("replay", () => {
  test("ten fresh databases built from the history are identical and hold only allowed tables", async () => {
    expect(migrationFiles().length).toBeGreaterThan(0);
    const results: string[] = [];
    for (let run = 0; run < 10; run++) {
      const database = await createDatabase();
      try {
        await applyMigrations(database.sql);
        const structure = await fingerprint(database.sql);
        const tables = structure.tables as { schemaname: string; tablename: string }[];
        expect(
          tables.filter((row) =>
            row.schemaname === "public"
              ? !ALLOWED_TABLES.includes(row.tablename)
              : !ALLOWED_PRIVATE_TABLES.includes(`${row.schemaname}.${row.tablename}`),
          ),
        ).toEqual([]);
        results.push(JSON.stringify(structure));
      } finally {
        await database.drop();
      }
    }
    expect(new Set(results).size).toBe(1);
  }, 300_000);
});
