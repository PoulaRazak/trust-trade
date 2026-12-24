// @vitest-environment node
import { describe, expect, test } from "vitest";
import { checkMigrations } from "../../../scripts/lib/check-migrations.mjs";

const OK = "-- comment\nbegin;\nselect 1;\ncommit;\n";
const file = (name: string, content = OK) => ({ path: `supabase/migrations/${name}`, content });
const merged = file("20261214000000_baseline.sql");
const onMain = new Map([[merged.path, merged.content]]);
const problems = (files: ReturnType<typeof file>[], main = onMain) =>
  checkMigrations(files, main).join("\n");

describe("checkMigrations", () => {
  test("accepts a merged file plus a newer one, with any line endings", () => {
    const newer = file("20261215000000_add_thing.sql", OK.replace(/\n/g, "\r\n"));
    expect(checkMigrations([merged, newer], onMain)).toEqual([]);
  });

  test.each([
    "2026121_short.sql",
    "20261215000000_Bad-Name.sql",
    "20261215000000_1abc.sql",
    "notes.sql",
  ])("rejects the name %s", (name) => {
    expect(problems([merged, file(name)])).toContain("file name");
  });

  test("rejects a duplicate version", () => {
    const files = [merged, file("20261215000000_a.sql"), file("20261215000000_b.sql")];
    expect(problems(files)).toContain("version 20261215000000 is used twice");
  });

  test.each(["20261213000000_older.sql", "20261214000000_same.sql"])(
    "rejects %s, which is not newer than main",
    (name) => {
      expect(problems([merged, file(name)])).toContain("not newer than");
    },
  );

  test.each([
    ["select 1;\ncommit;", "begin;"],
    ["begin;\nselect 1;", "commit;"],
    ["begin;\nselect 1;\ncommit;\nbegin;\nselect 2;\ncommit;", "more than one"],
    ["begin; select 1; commit; begin; select 2; commit;", "more than one"],
    ["begin;\nselect 1;\ncommit work;\nbegin;\nselect 2;\ncommit;", "more than one"],
    ["begin;\nselect 1;\nend;\nstart transaction;\nselect 2;\ncommit;", "more than one"],
    ["begin;\nselect 1;\nrollback;\nselect 2;\ncommit;", "more than one"],
  ])("rejects a file that is not one transaction: %s", (content, expected) => {
    expect(problems([merged, file("20261215000000_a.sql", content)])).toContain(expected);
  });

  test.each([
    "begin;\ndo $$ begin perform 1; end; $$;\ncommit;",
    "begin;\ndo $body$ begin perform 1; end; $body$;\ncommit;",
    "begin;\nselect 'it''s; commit; -- text';\ncommit;",
    "begin;\n/* commit; */ select 1; -- commit;\ncommit;",
    "begin;\nsavepoint a;\nrollback to savepoint a;\ncommit;",
  ])("accepts one transaction that only mentions transaction words: %s", (content) => {
    expect(problems([merged, file("20261215000000_a.sql", content)])).toBe("");
  });

  test("rejects a modified or removed merged file", () => {
    expect(problems([file("20261214000000_baseline.sql", "begin;\nselect 2;\ncommit;")])).toContain(
      "changed",
    );
    expect(problems([])).toContain("removed");
  });

  test("rejects migration files outside supabase/migrations/", () => {
    for (const path of [
      "supabase/20261215000000_a.sql",
      "supabase/migrations/old/20261215000000_a.sql",
    ]) {
      expect(problems([merged, { path, content: OK }])).toContain("must be in supabase/migrations/");
    }
  });
});
