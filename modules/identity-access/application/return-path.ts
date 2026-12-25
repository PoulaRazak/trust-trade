const ORIGIN = "https://return.invalid";

/** contracts/pages.md, "Safe return path". Anything else is ignored (FR-017). */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  if (!/^\/(ar|en)(\/|$)/.test(value) || /[\\\p{Cc}]/u.test(value)) return null;
  if (!URL.canParse(value, ORIGIN)) return null;
  const url = new URL(value, ORIGIN);
  // Parsing resolves "..", so the result is checked again.
  if (url.origin !== ORIGIN || !/^\/(ar|en)(\/|$)/.test(url.pathname)) return null;
  return url.pathname + url.search + url.hash;
}
