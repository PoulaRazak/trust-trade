import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { formMessages } from "@/components/account/form-state";
import { GoTo } from "@/components/account/go-to";
import { SignUpForm } from "@/components/account/sign-up-form";
import { TextLink } from "@/components/account/text-link";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { isSignedIn } from "@/modules/identity-access/application/current-user";
import { signUpAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.signUp.title };
}

export default async function SignUpPage() {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const dictionary = await getDictionary();
  const { account } = dictionary;
  if (await isSignedIn()) return <GoTo href={`/${locale}/account`} label={account.goTo} />;

  const signIn = `/${locale}/sign-in`;
  return (
    <>
      <h1 className="text-3xl font-semibold">{account.signUp.title}</h1>
      <SignUpForm
        action={signUpAction.bind(null, locale)}
        messages={formMessages(dictionary)}
        labels={{
          ...account.fields,
          submit: account.signUp.submit,
          sentTitle: account.signUp.sentTitle,
          sentBody: account.signUp.sentBody.split("{email}"),
          sendAgain: account.resend.title,
          signIn: account.signIn.title,
        }}
        links={{ signIn, resend: `/${locale}/resend-confirmation` }}
      />
      <p className="flex flex-wrap gap-x-2">
        {account.signUp.haveAccount}
        <TextLink href={signIn} label={account.signIn.title} />
      </p>
    </>
  );
}
