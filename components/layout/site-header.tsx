import Link from "next/link";
import type { ReactNode } from "react";

export function SiteHeader({
  homeHref,
  name,
  children,
}: {
  homeHref: string;
  name: string;
  /** The account links and the language switcher. */
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-8">
      <Link href={homeHref} className="rounded-sm py-1 font-semibold">
        {name}
      </Link>
      {children}
    </header>
  );
}
