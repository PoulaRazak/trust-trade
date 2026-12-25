import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { ConfirmForm } from "@/components/account/confirm-form";
import { formMessages } from "@/components/account/form-state";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { confirmAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.confirm.title };
}

export default async function ConfirmEmailPage({
  searchParams,
}: PageProps<"/[lang]/confirm-email">) {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const { token_hash: token } = await searchParams;
  const dictionary = await getDictionary();
  const { confirm, resend } = dictionary.account;

  return (
    <>
      <h1 className="text-3xl font-semibold">{confirm.title}</h1>
      <ConfirmForm
        action={confirmAction.bind(null, locale)}
        messages={formMessages(dictionary)}
        tokenHash={typeof token === "string" ? token : ""}
        labels={{ ...confirm, sendAgain: resend.title }}
        resendHref={`/${locale}/resend-confirmation`}
      />
    </>
  );
}
