// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { proxy } from "../../../proxy";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);
const token = (exp: number, mark: string) =>
  [encode({ alg: "ES256", kid: "k" }), encode({ sub: "u", session_id: "s", exp, mark }), encode("signature")].join(".");
const cookie = (expires: number, mark = "old") =>
  `tt-session=base64-${encode({
    access_token: token(expires, mark),
    refresh_token: "refresh-old",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expires,
    user: { id: "u" },
  })}`;

const call = (value?: string, path = "/en/account") =>
  proxy(new NextRequest(`http://localhost${path}`, { headers: value ? { cookie: value } : {} }));
const forwardedCookie = (response: Response) => response.headers.get("x-middleware-request-cookie") ?? "";

const service = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("CLIENT_IP_HEADER", "x-real-ip");
  vi.stubEnv("SUPABASE_URL", "https://auth.example.test");
  vi.stubEnv("DATABASE_URL", "postgresql://USER:PASSWORD@localhost:5432/DATABASE");
  vi.stubGlobal("fetch", service);
});
afterEach(() => {
  service.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("session refresh in the proxy", () => {
  test.each([
    ["without a session cookie", undefined],
    ["with a session that is still valid", cookie(now() + 1800)],
  ])("%s the service is not called and nothing is set", async (_, value) => {
    const response = await call(value);
    expect(service).not.toHaveBeenCalled();
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  test("an expired token is renewed for the page and the browser, and never cached", async () => {
    service.mockImplementation(async () =>
      Response.json({
        access_token: token(now() + 3600, "new"),
        refresh_token: "refresh-new",
        token_type: "bearer",
        expires_in: 3600,
        user: { id: "u" },
      }),
    );
    const response = await call(cookie(now() - 10));
    const set = response.headers.get("set-cookie")!;
    expect(set).toContain("tt-session=");
    for (const flag of [/HttpOnly/i, /Secure/i, /SameSite=lax/i, /Path=\/(;|$)/i]) expect(set).toMatch(flag);
    expect(response.headers.get("cache-control")).toMatch(/private.*no-store/);
    const renewed = set.match(/tt-session=([^;]+)/)![1];
    expect(forwardedCookie(response)).toContain(renewed);
    expect(forwardedCookie(response)).not.toContain(cookie(now() - 10).split("=")[1]);
    expect(response.headers.get("x-middleware-request-x-request-id")).toBeTruthy();
  });

  test("a session that ended is removed", async () => {
    service.mockImplementation(async () =>
      Response.json({ code: "refresh_token_not_found", message: "gone" }, { status: 400 }),
    );
    const response = await call(cookie(now() - 10));
    expect(response.headers.get("set-cookie")).toMatch(/tt-session=;.*Max-Age=0/i);
    expect(forwardedCookie(response)).not.toContain("tt-session=base64");
  });

  test("an outage keeps the cookie and does not hold the page", async () => {
    service.mockRejectedValue(new TypeError("fetch failed"));
    const started = Date.now();
    const response = await call(cookie(now() - 10));
    expect(Date.now() - started).toBeLessThan(6500);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(forwardedCookie(response)).toContain("tt-session=base64");
  }, 10_000);

  test("a renewal that is too slow is stopped, not finished unseen", async () => {
    let signal: AbortSignal | null | undefined;
    service.mockImplementation((_, init) => {
      signal = init?.signal;
      return new Promise((_, reject) => signal!.addEventListener("abort", () => reject(signal!.reason)));
    });
    await call(cookie(now() - 10));
    expect(signal?.aborted).toBe(true);
    const calls = service.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    for (const [, init] of service.mock.calls.slice(calls)) expect(init?.signal?.aborted).toBe(true);
  }, 12_000);

  test("a broken cookie does not break the page", async () => {
    expect((await call("tt-session=base64-%%%")).status).toBe(200);
  });
});
