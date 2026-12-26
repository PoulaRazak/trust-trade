// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  configureLogger,
  logger,
  logSecurityEvent,
  requestLogger,
  type SecurityEvent,
} from "@/platform/logging";

const requestHeaders = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: async () => ({ get: (name: string) => requestHeaders.get(name) ?? null }),
}));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const LEVELS = ["debug", "info", "warn", "error"] as const;

// Built at run time, so this file never trips the history secret scan.
const bearer = `Bearer ${"a1b2c3d4".repeat(5)}`;
const jwt = ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxMjM0NSJ9", "c2lnbmF0dXJlMTIz"].join(".");
const dbUrl = ["postgresql://app", "hunter2@db.example.test/x"].join(":");

let lines: string[];
const entries = () => lines.map((line) => JSON.parse(line));

beforeEach(() => {
  lines = [];
  requestHeaders.clear();
  configureLogger({ level: "info", environment: "local" });
  vi.spyOn(console, "log").mockImplementation((line) => void lines.push(String(line)));
});
afterEach(() => vi.restoreAllMocks());

describe("logger", () => {
  test("writes one JSON line with time, level, event and environment", () => {
    logger.info("groups.listed", { status: 200, durationMs: 4, lang: "ar", outcome: "ok" });
    expect(entries()).toEqual([
      {
        time: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/),
        level: "info",
        event: "groups.listed",
        environment: "local",
        status: 200,
        durationMs: 4,
        lang: "ar",
        outcome: "ok",
      },
    ]);
  });

  test("keeps one request identifier for every entry of a request logger", async () => {
    requestHeaders.set("x-request-id", "0b7e6a52-9d1f-4c8a-b0a4-1f2c3d4e5f60");
    const log = await requestLogger();
    log.info("a");
    log.error("b");
    expect(entries().map((entry) => entry.requestId)).toEqual([
      "0b7e6a52-9d1f-4c8a-b0a4-1f2c3d4e5f60",
      "0b7e6a52-9d1f-4c8a-b0a4-1f2c3d4e5f60",
    ]);
  });

  test.each([undefined, "not-a-uuid"])("generates an identifier when the header is %s", async (value) => {
    if (value) requestHeaders.set("x-request-id", value);
    (await requestLogger()).info("a");
    expect(entries()[0].requestId).toMatch(UUID);
  });

  test("drops and counts unapproved fields", () => {
    logger.info("a", { reviewText: "the review", token: "t0k3n", email: "a@example.test" });
    expect(entries()[0].droppedFieldCount).toBe(3);
    expect(lines.join()).not.toMatch(/the review|t0k3n|example\.test/);
  });

  test("marks invalid or sensitive values in approved fields", () => {
    logger.info(bearer, { route: dbUrl, requestId: jwt, status: 9999 });
    logger.info("a", { route: "/[lang]/groups/12345" });
    logger.info("a", { route: "/en/groups?q=secret" });
    for (const secret of [bearer, jwt, "hunter2", "12345", "q=secret"]) {
      expect(lines.join()).not.toContain(secret);
    }
    expect(entries()[0]).toMatchObject({ route: "[invalid]", status: "[invalid]" });
  });

  test("redacts a sensitive value that has a valid shape", () => {
    const run = "x9".repeat(20);
    logger.info(`login.${run}`, { route: `/[lang]/${"Ab".repeat(20)}` });
    expect(lines.join()).not.toContain(run);
    expect(entries()[0].event).toBe("[redacted]");
  });

  test("caps strings at 200 characters", () => {
    logger.info("a", { route: `/${"segment/".repeat(60)}` });
    expect(entries()[0].route).toHaveLength(200);
  });

  test("omits entries below the configured level", () => {
    logger.debug("a");
    expect(lines).toEqual([]);
    configureLogger({ level: "debug", environment: "local" });
    logger.debug("a");
    expect(lines).toHaveLength(1);
  });

  test("never throws, and writes a fallback line", () => {
    vi.mocked(console.log).mockImplementation(() => {
      throw new Error("sink down");
    });
    const fallback = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => logger.error("a")).not.toThrow();
    expect(fallback).toHaveBeenCalledOnce();
  });

  test("never throws when reading a field throws", () => {
    const fallback = vi.spyOn(console, "error").mockImplementation(() => {});
    const fields = {
      get status(): number {
        throw new Error("bad field");
      },
    };
    expect(() => logger.info("a", fields)).not.toThrow();
    expect(() => logSecurityEvent("access.denied", fields)).not.toThrow();
    expect(fallback).toHaveBeenCalledTimes(2);
  });

  test("records only the catalogued security events, at warn", () => {
    logSecurityEvent("access.denied", { route: "/[lang]/admin" });
    expect(entries()).toMatchObject([
      { level: "warn", event: "access.denied", securityEvent: "access.denied" },
    ]);
    logSecurityEvent("auth.rate_limited");
    expect(entries()[1]).toMatchObject({ level: "warn", securityEvent: "auth.rate_limited" });
    logSecurityEvent("auth.password_reset");
    expect(entries()[2]).toMatchObject({ level: "warn", securityEvent: "auth.password_reset" });
    lines = [];
    logSecurityEvent("made.up" as SecurityEvent);
    expect(entries().filter((entry) => entry.securityEvent)).toEqual([]);
    expect(entries()).toMatchObject([{ event: "logging.unknown_security_event" }]);
  });

  test("SC-006: no sensitive sample appears through any method", async () => {
    const samples = [bearer, jwt, dbUrl, "This group took my money", "screenshot-of-payment.png"];
    const log = await requestLogger();
    for (const sample of samples) {
      const fields = { token: sample, password: sample, reviewText: sample, evidence: sample };
      for (const level of LEVELS) {
        logger[level]("a", fields);
        log[level]("a", fields);
      }
      logSecurityEvent("evidence.accessed", fields);
    }
    expect(lines.length).toBeGreaterThan(0);
    for (const sample of samples) expect(lines.join("\n")).not.toContain(sample);
  });
});
