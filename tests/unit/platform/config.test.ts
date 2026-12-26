// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const SECRET = "sentinel-do-not-print-7d1c";
const URL_OK = "postgresql://USER:PASSWORD@localhost:5432/DATABASE";
const REQUIRED = {
  APP_ENV: "local",
  DATABASE_URL: URL_OK,
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_PUBLISHABLE_KEY: "publishable",
  ATTEMPT_HASH_KEY: "k".repeat(32),
};

async function load() {
  return (await import("@/platform/config")).loadServerEnv;
}

function stub(values: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
}

function messageOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("expected a failure");
}

describe("loadServerEnv", () => {
  beforeEach(() => {
    vi.resetModules();
    stub({ ...REQUIRED, LOG_LEVEL: undefined, CLIENT_IP_HEADER: undefined });
  });
  afterEach(() => vi.unstubAllEnvs());

  test("parses valid settings and defaults LOG_LEVEL to info", async () => {
    expect((await load())()).toEqual({ ...REQUIRED, LOG_LEVEL: "info" });
  });

  test.each(Object.keys(REQUIRED))("names a missing %s", async (name) => {
    stub({ [name]: undefined });
    const loadServerEnv = await load();
    expect(messageOf(loadServerEnv)).toContain(`${name}: missing`);
  });

  test("treats an empty setting as missing and lists every problem", async () => {
    stub({ APP_ENV: "", DATABASE_URL: "" });
    const message = messageOf(await load());
    expect(message).toContain("APP_ENV: missing");
    expect(message).toContain("DATABASE_URL: missing");
  });

  test.each([
    ["APP_ENV", "not one of local, preview, production"],
    ["DATABASE_URL", "not a postgres URL"],
    ["LOG_LEVEL", "not one of debug, info, warn, error"],
    ["SUPABASE_URL", "not an https URL"],
    ["ATTEMPT_HASH_KEY", "shorter than 32 characters"],
    ["CLIENT_IP_HEADER", "not a header name"],
  ])("explains an invalid %s without printing the value", async (name, reason) => {
    stub({ [name]: name === "CLIENT_IP_HEADER" ? `${SECRET} x` : SECRET });
    const message = messageOf(await load());
    expect(message).toContain(`${name}: invalid ${reason}`);
    expect(message).not.toContain(SECRET);
  });

  test("rejects a non-postgres URL without printing it", async () => {
    stub({ DATABASE_URL: `https://${SECRET}.example.test` });
    const message = messageOf(await load());
    expect(message).toContain("DATABASE_URL: invalid not a postgres URL");
    expect(message).not.toContain(SECRET);
  });

  test.each(["preview", "production"])("needs CLIENT_IP_HEADER in %s", async (appEnv) => {
    stub({ APP_ENV: appEnv });
    expect(messageOf(await load())).toContain("CLIENT_IP_HEADER: missing");
    vi.resetModules();
    stub({ CLIENT_IP_HEADER: "x-real-ip", SUPABASE_URL: "https://auth.example.test" });
    expect((await load())().CLIENT_IP_HEADER).toBe("x-real-ip");
  });

  test.each(["preview", "production"])("refuses an http SUPABASE_URL in %s", async (appEnv) => {
    stub({ APP_ENV: appEnv, CLIENT_IP_HEADER: "x-real-ip" });
    expect(messageOf(await load())).toContain("SUPABASE_URL: invalid not an https URL");
  });

  test("caches the first result", async () => {
    const loadServerEnv = await load();
    const first = loadServerEnv();
    stub({ APP_ENV: "production" });
    expect(loadServerEnv()).toBe(first);
  });
});
