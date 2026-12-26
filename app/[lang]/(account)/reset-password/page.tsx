import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { formMessages } from "@/components/account/form-state";
import { ResetPasswordForm } from "@/components/account/reset-password-form";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { isResetLinkValid } from "@/modules/identity-access/application/reset-password";
import { handleBoundary } from "@/platform/boundary";
import { resetPasswordAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.reset.title };
}

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/[lang]/reset-password">) {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const { token_hash: token } = await searchParams;
  const dictionary = await getDictionary();
  const { confirm, fields, reset, signIn } = dictionary.account;

  // A failure can write a log line with the time, which a prerender must not do.
  await io();
  const valid = await handleBoundary("account.check_reset_link", () =>
    isResetLinkValid({ tokenHash: token }),
  );

  return (
    <>
      <h1 className="text-3xl font-semibold">{reset.title}</h1>
      <ResetPasswordForm
        action={resetPasswordAction}
        messages={formMessages(dictionary)}
        tokenHash={typeof token === "string" ? token : ""}
        // When the check itself fails, the form stays: sending it checks again.
        linkValid={!valid.ok || valid.data}
        labels={{
          ...reset,
          passwordHint: fields.passwordHint,
          invalidTitle: confirm.invalidTitle,
          invalidBody: confirm.invalidBody,
          signIn: signIn.title,
        }}
        links={{ forgot: `/${locale}/forgot-password`, signIn: `/${locale}/sign-in` }}
      />
    </>
  );
}
