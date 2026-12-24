import type { ErrorKind, FieldCode } from "./kinds";
import type { PublicError } from "./result";

export class AppError extends Error {
  readonly kind: ErrorKind;
  readonly fieldErrors?: Record<string, FieldCode>;

  /** `cause` is internal: never serialised, never shown. */
  constructor(
    kind: ErrorKind,
    options: { fieldErrors?: Record<string, FieldCode>; cause?: unknown } = {},
  ) {
    super(kind, { cause: options.cause });
    this.kind = kind;
    this.fieldErrors = options.fieldErrors;
  }
}

export function toAppError(value: unknown): AppError {
  return value instanceof AppError ? value : new AppError("unexpected", { cause: value });
}

export function toPublicError({ kind, fieldErrors }: AppError | PublicError): PublicError {
  return fieldErrors ? { kind, fieldErrors } : { kind };
}
