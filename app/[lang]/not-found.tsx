import Link from "next/link";
import { lang } from "next/root-params";
import { StateMessage } from "@/components/ui/state-message";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export default async function NotFound() {
  const value = await lang();
  const locale = hasLocale(value) ? value : DEFAULT_LOCALE;
  const { states } = await getDictionary();

  return (
    <StateMessage
      variant="notFound"
      title={states.notFound.title}
      body={states.notFound.body}
      actions={
        <Link href={`/${locale}`} className="rounded-sm underline underline-offset-4">
          {states.notFound.home}
        </Link>
      }
    />
  );
}
