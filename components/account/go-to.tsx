"use client";

import { useEffect } from "react";

/**
 * Sends a person to another page from inside a page. `redirect()` there needs JavaScript,
 * so this adds a refresh tag and a visible link. `href` is always one of our own paths.
 */
export function GoTo({ href, label }: { href: string; label: string }) {
  useEffect(() => window.location.replace(href), [href]);
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${href}`} />
      <a href={href} className="self-start rounded-sm underline underline-offset-4">
        {label}
      </a>
    </>
  );
}
