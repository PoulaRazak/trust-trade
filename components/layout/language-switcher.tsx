"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_MAX_AGE, otherLocale, type Locale } from "@/i18n/config";
import { useMessages } from "@/i18n/messages-provider";

function remember(locale: Locale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${LANGUAGE_COOKIE}=${locale}; Path=/; SameSite=Lax; Max-Age=${LANGUAGE_COOKIE_MAX_AGE}${secure}`;
}

function PlainLink({ current, path }: { current: Locale; path: string }) {
  const messages = useMessages();
  const target = otherLocale(current);

  return (
    // A full navigation, so <html lang dir> always comes from the server.
    <a
      href={`/${target}${path}`}
      lang={target}
      hrefLang={target}
      title={messages.nav.languageSwitcherLabel}
      className="rounded-sm underline underline-offset-4"
      onClick={() => remember(target)}
    >
      {messages.languages[target]}
    </a>
  );
}

function SwitcherLink({ current, query }: { current: Locale; query: string }) {
  const rest = usePathname().replace(/^\/(ar|en)(?=\/|$)/, "");
  return <PlainLink current={current} path={query ? `${rest}?${query}` : rest} />;
}

function SwitcherLinkWithQuery({ current }: { current: Locale }) {
  return <SwitcherLink current={current} query={useSearchParams().toString()} />;
}

export function LanguageSwitcher({ current }: { current: Locale }) {
  return (
    // Outer fallback: the path is unknown while prerendering a dynamic route.
    // Inner fallback: the query string is only known in the browser.
    <Suspense fallback={<PlainLink current={current} path="" />}>
      <Suspense fallback={<SwitcherLink current={current} query="" />}>
        <SwitcherLinkWithQuery current={current} />
      </Suspense>
    </Suspense>
  );
}
