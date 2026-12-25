import { AppError } from "@/platform/errors";

type ProviderError = { status?: number; code?: string; name?: string };

/** The one place that turns a failure of the sign-in service into ours. */
export function mapProviderError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const { status, code, name } = (error ?? {}) as ProviderError;
  const unavailable =
    name === "AuthRetryableFetchError" ||
    status === 0 ||
    status === 429 ||
    (status !== undefined && status >= 500 && code !== "unexpected_failure");
  return new AppError(unavailable ? "temporarily_unavailable" : "unexpected", { cause: error });
}
