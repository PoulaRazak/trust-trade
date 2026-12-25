import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { isSignedIn } from "@/modules/identity-access/application/current-user";

const linkClass = "rounded-sm underline underline-offset-4";

/** Also the placeholder: without JavaScript it stays, and works for everyone. */
export function AccountLink({ locale, label }: { locale: Locale; label: string }) {
  return (
    <Link href={`/${locale}/account`} className={linkClass}>
      {label}
    </Link>
  );
}

export async function AccountNav({
  locale,
  labels,
  signOut,
}: {
  locale: Locale;
  labels: { signIn: string; account: string; signOut: string };
  signOut: () => Promise<void>;
}) {
  if (!(await isSignedIn())) {
    return (
      <Link href={`/${locale}/sign-in`} className={linkClass}>
        {labels.signIn}
      </Link>
    );
  }
  return (
    <>
      <AccountLink locale={locale} label={labels.account} />
      <form action={signOut}>
        <button type="submit" className={linkClass}>
          {labels.signOut}
        </button>
      </form>
    </>
  );
}
