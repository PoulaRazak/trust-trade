import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { formMessages } from "@/components/account/form-state";
import { ResendForm } from "@/components/account/resend-form";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { forgotPasswordAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.forgot.title };
}

/** Also for signed-in people: it is their only way to a new password. */
export default async function ForgotPasswordPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dictionary = await getDictionary();
  const { fields, forgot } = dictionary.account;

  return (
    <>
      <h1 className="text-3xl font-semibold">{forgot.title}</h1>
      <p>{forgot.body}</p>
      <ResendForm
        action={forgotPasswordAction.bind(null, locale)}
        messages={formMessages(dictionary)}
        labels={{
          email: fields.email,
          submit: forgot.submit,
          sentTitle: forgot.sentTitle,
          sentBody: forgot.sentBody,
        }}
      />
    </>
  );
}
