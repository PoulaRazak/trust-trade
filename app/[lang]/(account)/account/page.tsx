import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { GoTo } from "@/components/account/go-to";
import { Notice } from "@/components/account/notice";
import { StateMessage } from "@/components/ui/state-message";
import { UserText } from "@/components/ui/user-text";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/i18n/format";
import { getOwnAccount } from "@/modules/identity-access/application/own-account";
import { handleBoundary } from "@/platform/boundary";
import { signOutAction } from "../actions";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).account.own.title };
}

export default async function AccountPage({ searchParams }: PageProps<"/[lang]/account">) {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  const { account, errors, states } = await getDictionary();
  const { fields, goTo, nav, own } = account;

  const signOutFailed = (await searchParams).sign_out === "failed" && (
    <Notice tone="error" title={own.signOutFailedTitle}>
      <p>{own.signOutFailedBody}</p>
    </Notice>
  );

  // Reading the account can write a log line with the time, which a prerender must not do.
  await io();
  const result = await handleBoundary("account.read", getOwnAccount);
  if (!result.ok) {
    if (result.error.kind === "not_signed_in") {
      return <GoTo href={`/${locale}/sign-in?next=/${locale}/account`} label={goTo} />;
    }
    const outage = result.error.kind === "temporarily_unavailable";
    return (
      <>
        {signOutFailed}
        <StateMessage
          variant="error"
          title={states.error.title}
          body={outage ? errors.temporarilyUnavailable : errors.unexpected}
        />
      </>
    );
  }

  const { displayName, email, createdAt } = result.data;
  return (
    <>
      <h1 className="text-3xl font-semibold">{own.title}</h1>
      {signOutFailed}
      <dl className="flex flex-col gap-4 break-words">
        <div>
          <dt className="font-medium">{fields.displayName}</dt>
          <dd>
            <UserText>{displayName}</UserText>
          </dd>
        </div>
        <div>
          <dt className="font-medium">{fields.email}</dt>
          <dd>
            <UserText>{email}</UserText>
          </dd>
          <dd className="text-sm">{own.emailConfirmed}</dd>
        </div>
        <div>
          <dt className="font-medium">{own.createdAt}</dt>
          <dd>{formatDate(locale, createdAt, { dateStyle: "long" })}</dd>
        </div>
      </dl>
      <form action={signOutAction.bind(null, locale)}>
        <button type="submit" className="rounded-sm border border-border px-4 py-2">
          {nav.signOut}
        </button>
      </form>
    </>
  );
}
