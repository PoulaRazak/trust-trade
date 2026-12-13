"use client";

import { LANGUAGES, LOCALES } from "@/i18n/config";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";
import { fontVariables } from "./fonts";
import "./globals.css";

const dictionaries = { ar, en };

// Last resort: the root layout failed, so the language is unknown and both are shown.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ar" dir="rtl" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col items-center justify-center gap-8 px-4 text-center">
        <title>{ar.site.name}</title>
        <main className="flex flex-col gap-8">
          {LOCALES.map((locale) => (
            <section
              key={locale}
              lang={locale}
              dir={LANGUAGES[locale].dir}
              className="flex flex-col items-center gap-3"
            >
              <h1 className="text-2xl font-semibold">{dictionaries[locale].states.error.title}</h1>
              <p>{dictionaries[locale].states.error.body}</p>
              <button
                type="button"
                onClick={() => retry()}
                className="rounded-sm border border-border px-4 py-2"
              >
                {dictionaries[locale].states.error.retry}
              </button>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
