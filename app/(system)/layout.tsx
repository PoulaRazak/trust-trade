import type { Metadata } from "next";
import { DEFAULT_LOCALE, LANGUAGES } from "@/i18n/config";
import { loadDictionary } from "@/i18n/dictionaries";
import { fontVariables } from "../fonts";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await loadDictionary(DEFAULT_LOCALE);
  return { title: meta.title, description: meta.description };
}

export default function SystemLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      dir={LANGUAGES[DEFAULT_LOCALE].dir}
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-12">
          {children}
        </main>
      </body>
    </html>
  );
}
