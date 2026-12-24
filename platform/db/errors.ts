import "server-only";
import { AppError } from "@/platform/errors";

const UNAVAILABLE = new Set([
  // Network and driver.
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "CONNECT_TIMEOUT",
  "CONNECTION_CLOSED",
  "CONNECTION_ENDED",
  "CONNECTION_DESTROYED",
  // Postgres: shutting down, too many connections. Class 08 is matched below.
  "57P01",
  "53300",
]);

/** contracts/errors-and-validation.md, database error mapping. */
export function mapDbError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const code = String((error as { code?: unknown } | null | undefined)?.code ?? "");
  const kind =
    UNAVAILABLE.has(code) || /^08[0-9A-Z]{3}$/.test(code)
      ? "temporarily_unavailable"
      : code === "23505"
        ? "conflict"
        : "unexpected";
  return new AppError(kind, { cause: error });
}
