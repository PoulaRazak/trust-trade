import { NextResponse, type NextRequest } from "next/server";
import { LANGUAGE_COOKIE, RESERVED_NOT_FOUND_PATH } from "./i18n/config";
import { resolveRoute } from "./i18n/resolve";

export function proxy(request: NextRequest) {
  const decision = resolveRoute(
    request.nextUrl.pathname,
    request.cookies.get(LANGUAGE_COOKIE)?.value,
  );
  // A fresh identifier for the logs, replacing anything the client sent.
  const headers = new Headers(request.headers);
  headers.set("x-request-id", crypto.randomUUID());
  if (decision.kind === "pass") return NextResponse.next({ request: { headers } });

  const url = request.nextUrl.clone();
  if (decision.kind === "notFound") {
    url.pathname = RESERVED_NOT_FOUND_PATH;
    return NextResponse.rewrite(url, { request: { headers } });
  }

  // Temporary and uncacheable: the target depends on this visitor's cookie.
  url.pathname = decision.to;
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Vary", "Cookie");
  return response;
}

export const config = {
  // Page addresses only: skips /_next and any path whose last segment contains a dot.
  matcher: ["/((?!_next(?:/|$)|.*\\.[^/]*$).*)"],
};
