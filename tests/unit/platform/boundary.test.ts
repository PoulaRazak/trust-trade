// @vitest-environment node
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { handleBoundary } from "@/platform/boundary";
import { AppError } from "@/platform/errors";
import { mapDbError } from "@/platform/db/errors";

describe("handleBoundary", () => {
  let lines: string[];
  beforeEach(() => {
    lines = [];
    vi.spyOn(console, "log").mockImplementation((line) => void lines.push(String(line)));
  });
  afterEach(() => vi.restoreAllMocks());

  const entries = () => lines.map((line) => JSON.parse(line));

  test("passes a result or a plain value through without logging", async () => {
    expect(await handleBoundary("x.run", async () => ({ ok: true as const, data: 1 }))).toEqual({
      ok: true,
      data: 1,
    });
    expect(await handleBoundary("x.run", async () => 2)).toEqual({ ok: true, data: 2 });
    expect(lines).toEqual([]);
  });

  test.each([
    [new AppError("not_allowed"), "not_allowed", "warn"],
    [mapDbError(Object.assign(new Error("secret host"), { code: "ECONNREFUSED" })),
      "temporarily_unavailable", "error"],
    [new Error("secret stack"), "unexpected", "error"],
    ["secret text", "unexpected", "error"],
  ])("turns %s into a public error and logs one line", async (thrown, kind, level) => {
    const result = await handleBoundary("x.run", async () => {
      throw thrown;
    });
    expect(result).toEqual({ ok: false, error: { kind } });
    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toMatchObject({ level, errorKind: kind, outcome: "failed", event: "x.run" });
    expect(lines.join() + JSON.stringify(result)).not.toContain("secret");
  });

  test("logs a returned failure too", async () => {
    const result = await handleBoundary("x.run", async () => ({
      ok: false as const,
      error: { kind: "conflict" as const },
    }));
    expect(result).toEqual({ ok: false, error: { kind: "conflict" } });
    expect(entries()).toMatchObject([{ errorKind: "conflict", level: "info" }]);
  });

  test("returns only the public fields of a returned failure", async () => {
    const error = { kind: "conflict" as const, internalId: "record-123" };
    const result = await handleBoundary("x.run", async () => ({ ok: false as const, error }));
    expect(result).toEqual({ ok: false, error: { kind: "conflict" } });
  });

  test.each([
    { ok: false, error: { kind: "secret_kind", detail: "secret" } },
    { ok: false, error: "secret text" },
    { ok: false, error: null },
    { ok: false },
  ])("turns the malformed failure %j into an unexpected error", async (value) => {
    const result = await handleBoundary<unknown>("x.run", async () => value);
    expect(result).toEqual({ ok: false, error: { kind: "unexpected" } });
    expect(entries()).toMatchObject([{ errorKind: "unexpected", level: "error" }]);
    expect(lines.join()).not.toContain("secret");
  });

  test("lets Next's redirect through", async () => {
    await expect(handleBoundary("x.run", async () => redirect("/ar"))).rejects.toThrow(
      "NEXT_REDIRECT",
    );
    expect(lines).toEqual([]);
  });
});
