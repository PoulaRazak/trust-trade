// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const load = async () => (await import("../../../instrumentation")).register;

describe("register", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("DATABASE_URL", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  test("does nothing outside the Node.js runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await expect((await load())()).resolves.toBeUndefined();
  });

  test("stops start-up, naming the missing setting and no value", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("LOG_LEVEL", "sentinel-value-91ab");
    // Next keeps serving (with 500s) after a throwing register, so the process must end.
    const exit = vi.spyOn(process, "exit").mockImplementation(() => undefined as never);
    const printed = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = await (await load())().then(
      () => undefined,
      (reason: Error) => reason,
    );
    expect(error?.message).toContain("DATABASE_URL: missing");
    expect(error?.message).not.toContain("sentinel-value-91ab");
    expect(exit).toHaveBeenCalledWith(1);
    expect(printed).toHaveBeenCalledWith(error?.message);
  });
});
