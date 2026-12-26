import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { formMessages } from "@/components/account/form-state";
import { GoTo } from "@/components/account/go-to";
import { SignInForm } from "@/components/account/sign-in-form";
import { TextLink } from "@/components/account/text-link";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { isSignedIn } from "@/modules/identity-access/application/current-user";
import { safeReturnPath } from "@/modules/identity-access/application/return-path";
import { signInAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.signIn.title };
}

export default async function SignInPage({ searchParams }: PageProps<"/[lang]/sign-in">) {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const query = await searchParams;
  const next = safeReturnPath(query.next);
  const dictionary = await getDictionary();
  const { fields, forgot, goTo, resend, signIn, signUp } = dictionary.account;
  if (await isSignedIn()) return <GoTo href={next ?? `/${locale}/account`} label={goTo} />;

  return (
    <>
      <h1 className="text-3xl font-semibold">{signIn.title}</h1>
      {query.confirmed === "1" ? (
        <p role="status" className="border-s-4 border-border ps-4">
          {signIn.confirmed}
        </p>
      ) : null}
      <SignInForm
        action={signInAction.bind(null, locale)}
        messages={formMessages(dictionary)}
        labels={{ ...signIn, email: fields.email, password: fields.password, sendAgain: resend.title }}
        next={next}
        resendHref={`/${locale}/resend-confirmation`}
      />
      <TextLink href={`/${locale}/forgot-password`} label={forgot.link} />
      <p className="flex flex-wrap gap-x-2">
        {signIn.noAccount}
        <TextLink href={`/${locale}/sign-up`} label={signUp.title} />
      </p>
    </>
  );
}
