// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const requestHeaders = new Headers();
vi.mock("next/headers", () => ({ headers: async () => requestHeaders, cookies: async () => ({ getAll: () => [] }) }));

const load = () => import("@/platform/auth");
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("DATABASE_URL", "postgresql://USER:PASSWORD@localhost:5432/DATABASE");
  for (const name of [...requestHeaders.keys()]) requestHeaders.delete(name);
});
afterEach(() => vi.unstubAllEnvs());

describe("request source", () => {
  test("reads only the configured header", async () => {
    vi.stubEnv("CLIENT_IP_HEADER", "x-real-ip");
    requestHeaders.set("x-real-ip", "192.0.2.1");
    requestHeaders.set("x-forwarded-for", "203.0.113.9");
    expect(await (await load()).requestSource()).toBe("192.0.2.1");
  });

  test("a visitor can't choose a source through another header or an added entry", async () => {
    vi.stubEnv("CLIENT_IP_HEADER", "x-forwarded-for");
    requestHeaders.set("x-forwarded-for", "203.0.113.9, 192.0.2.1");
    expect(await (await load()).requestSource()).toBe("192.0.2.1");
  });

  test("without a header setting everyone shares one source", async () => {
    requestHeaders.set("x-forwarded-for", "203.0.113.9");
    expect(await (await load()).requestSource()).toBe("unknown");
  });
});

describe("attempt key", () => {
  test("depends on the kind, every part and the secret, and shows none of them", async () => {
    const { hashAttemptKey } = await load();
    const key = hashAttemptKey("sign_in", ["a@example.test", "s"]);
    expect(key).toHaveLength(32);
    expect(key.equals(hashAttemptKey("sign_in", ["a@example.test", "s"]))).toBe(true);
    for (const other of [
      hashAttemptKey("sign_up", ["a@example.test", "s"]),
      hashAttemptKey("sign_in", ["a@example.test", "t"]),
      hashAttemptKey("sign_in", ["a@example.tests", ""]),
    ]) expect(key.equals(other)).toBe(false);
    vi.resetModules();
    vi.stubEnv("ATTEMPT_HASH_KEY", "another-key-that-is-long-enough-0000");
    expect(key.equals((await load()).hashAttemptKey("sign_in", ["a@example.test", "s"]))).toBe(false);
  });
});
