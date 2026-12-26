// data-model.md, Log Entry. This is the whole list: adding a field or a security
// event is a reviewed change to the contract, this file and its tests.
import { ERROR_KINDS, type ErrorKind } from "@/platform/errors";

export const LEVELS = ["debug", "info", "warn", "error"] as const;
export type Level = (typeof LEVELS)[number];

export const SECURITY_EVENTS = [
  "auth.sign_in_failed",
  "auth.rate_limited",
  "auth.password_reset",
  "access.denied",
  "evidence.accessed",
] as const;
export type SecurityEvent = (typeof SECURITY_EVENTS)[number];

export type LogFields = {
  requestId?: string;
  errorKind?: ErrorKind;
  outcome?: "ok" | "denied" | "failed";
  lang?: "ar" | "en";
  /** A route pattern such as `/[lang]/groups/[id]`, never a real path. */
  route?: string;
  status?: number;
  durationMs?: number;
  securityEvent?: SecurityEvent;
  /** Anything else is dropped and counted. */
  [other: string]: unknown;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

const oneOf = (values: readonly string[]) => (value: unknown) =>
  typeof value === "string" && values.includes(value);
const integer = (min: number, max: number) => (value: unknown) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

/** An id segment: a number, a UUID, or a long token containing a digit. */
const ID_SEGMENT = /^(\d+|[0-9a-f-]{36}|(?=.*\d)[\w-]{16,})$/i;

export const EVENT_NAME = /^[a-z][a-z0-9_.]*$/;

/** The approved fields a caller may set, each with its shape. */
export const CALLER_FIELDS: Record<string, (value: unknown) => boolean> = {
  requestId: isUuid,
  errorKind: oneOf(ERROR_KINDS),
  outcome: oneOf(["ok", "denied", "failed"]),
  lang: oneOf(["ar", "en"]),
  route: (value) =>
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.includes("?") &&
    !value.split("/").some((segment) => ID_SEGMENT.test(segment)),
  status: integer(100, 599),
  durationMs: integer(0, Number.MAX_SAFE_INTEGER),
  securityEvent: oneOf(SECURITY_EVENTS),
};
