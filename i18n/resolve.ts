import { DEFAULT_LOCALE, hasLocale } from "./config";

export type RouteDecision =
  | { kind: "pass" }
  | { kind: "redirect"; to: string }
  | { kind: "notFound" };

/** Decides what the proxy does with a page address. File requests never reach it. */
export function resolveRoute(pathname: string, cookieValue: string | undefined): RouteDecision {
  if (pathname === "/") {
    return {
      kind: "redirect",
      to: `/${hasLocale(cookieValue) ? cookieValue : DEFAULT_LOCALE}`,
    };
  }
  return hasLocale(pathname.split("/")[1]) ? { kind: "pass" } : { kind: "notFound" };
}
