import { describe, expect, test } from "vitest";
import { applyFile, applyMigrations, createDatabase, fingerprint } from "./helpers";

describe("atomic change", () => {
  test("a broken migration names its file and leaves nothing behind", async () => {
    const database = await createDatabase();
    try {
      await applyMigrations(database.sql);
      const before = await fingerprint(database.sql);
      await expect(applyFile(database.sql, "tests/fixtures/migrations/broken.sql")).rejects.toThrow(
        "broken.sql",
      );
      expect(await fingerprint(database.sql)).toEqual(before);
    } finally {
      await database.drop();
    }
  });
});
