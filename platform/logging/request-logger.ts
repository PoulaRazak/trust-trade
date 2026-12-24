import { headers } from "next/headers";
import { isUuid } from "./fields";
import { createLogger } from "./logger";

/**
 * Request-time code only (Server Actions, Route Handlers, error paths, dynamic
 * components): `headers()` must never be reached while prerendering.
 */
export async function requestLogger() {
  let requestId: string | null = null;
  try {
    requestId = (await headers()).get("x-request-id");
  } catch {
    // No request scope, so there is no header to read.
  }
  return createLogger({ requestId: isUuid(requestId) ? requestId : crypto.randomUUID() });
}
