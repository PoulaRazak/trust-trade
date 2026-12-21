import { unstable_rethrow } from "next/navigation";
import {
  logLevelFor,
  toAppError,
  toPublicError,
  type PublicError,
  type Result,
} from "@/platform/errors";
import { requestLogger } from "@/platform/logging";

function isResult<T>(value: Result<T> | T): value is Result<T> {
  if (typeof value !== "object" || value === null || !("ok" in value)) return false;
  return value.ok === true ? "data" in value : value.ok === false && "error" in value;
}

async function failure(event: string, error: PublicError) {
  const log = await requestLogger();
  log[logLevelFor(error.kind)](event, { errorKind: error.kind, outcome: "failed" });
  return { ok: false as const, error };
}

/**
 * For Server Actions and Route Handlers: every failure is logged once and reaches
 * the caller as a safe error.
 */
export async function handleBoundary<T>(
  event: string,
  fn: () => Promise<Result<T> | T>,
): Promise<Result<T>> {
  try {
    const value = await fn();
    if (!isResult(value)) return { ok: true, data: value };
    return value.ok ? value : failure(event, value.error);
  } catch (thrown) {
    unstable_rethrow(thrown); // redirect() and notFound() work by throwing
    return failure(event, toPublicError(toAppError(thrown)));
  }
}
