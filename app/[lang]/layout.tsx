import type { Metadata } from "next";
import { lang } from "next/root-params";
import { Suspense } from "react";
import { AccountLink, AccountNav } from "@/components/layout/account-nav";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { DEFAULT_LOCALE, hasLocale, LANGUAGES, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { MessagesProvider } from "@/i18n/messages-provider";
import { fontVariables } from "../fonts";
import { signOutAction } from "./(account)/actions";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((value) => ({ lang: value }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getDictionary();
  return {
    title: { default: meta.title, template: meta.titleTemplate },
    description: meta.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const value = await lang();
  const locale = hasLocale(value) ? value : DEFAULT_LOCALE;
  const dictionary = await getDictionary();

  return (
    <html lang={locale} dir={LANGUAGES[locale].dir} className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MessagesProvider
          messages={{
            nav: { languageSwitcherLabel: dictionary.nav.languageSwitcherLabel },
            languages: dictionary.languages,
            states: { error: dictionary.states.error },
          }}
        >
          <SkipLink label={dictionary.nav.skipToContent} />
          <SiteHeader homeHref={`/${locale}`} name={dictionary.site.name}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Suspense fallback={<AccountLink locale={locale} label={dictionary.account.nav.account} />}>
                <AccountNav
                  locale={locale}
                  labels={dictionary.account.nav}
                  signOut={signOutAction.bind(null, locale)}
                />
              </Suspense>
              <LanguageSwitcher current={locale} />
            </div>
          </SiteHeader>
          <main
            id="main-content"
            tabIndex={-1}
            className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-12 text-center sm:px-8"
          >
            {children}
          </main>
          <SiteFooter name={dictionary.site.name} />
        </MessagesProvider>
      </body>
    </html>
  );
}
