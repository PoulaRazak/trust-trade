import type { ErrorKind, FieldCode } from "./kinds";

/** The only error shape that may be sent to a browser. */
export type PublicError = { kind: ErrorKind; fieldErrors?: Record<string, FieldCode> };

export type Result<T> = { ok: true; data: T } | { ok: false; error: PublicError };
