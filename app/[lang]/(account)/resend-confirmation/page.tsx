import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { formMessages } from "@/components/account/form-state";
import { GoTo } from "@/components/account/go-to";
import { ResendForm } from "@/components/account/resend-form";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { isSignedIn } from "@/modules/identity-access/application/current-user";
import { resendAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.resend.title };
}

export default async function ResendConfirmationPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dictionary = await getDictionary();
  const { fields, goTo, resend } = dictionary.account;
  if (await isSignedIn()) return <GoTo href={`/${locale}/account`} label={goTo} />;

  return (
    <>
      <h1 className="text-3xl font-semibold">{resend.title}</h1>
      <p>{resend.body}</p>
      <ResendForm
        action={resendAction}
        messages={formMessages(dictionary)}
        labels={{
          email: fields.email,
          submit: resend.submit,
          sentTitle: resend.sentTitle,
          sentBody: resend.sentBody,
        }}
      />
    </>
  );
}
