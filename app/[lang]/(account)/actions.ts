"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import type { FormState } from "@/components/account/form-state";
import { DEFAULT_LOCALE, hasLocale, type Locale } from "@/i18n/config";
import { confirmEmail } from "@/modules/identity-access/application/confirm-email";
import { getRequestContext } from "@/modules/identity-access/application/request-context";
import { requestPasswordReset } from "@/modules/identity-access/application/request-password-reset";
import { resendConfirmation } from "@/modules/identity-access/application/resend-confirmation";
import { resetPassword } from "@/modules/identity-access/application/reset-password";
import { safeReturnPath } from "@/modules/identity-access/application/return-path";
import { signIn } from "@/modules/identity-access/application/sign-in";
import { signOut } from "@/modules/identity-access/application/sign-out";
import { signUp } from "@/modules/identity-access/application/sign-up";
import { handleBoundary } from "@/platform/boundary";
import type { Result } from "@/platform/errors";

// Every argument comes from the browser and can be changed, the language included.

const known = (lang: unknown): Locale =>
  typeof lang === "string" && hasLocale(lang) ? lang : DEFAULT_LOCALE;

/** An empty field counts as missing, so the message is "enter it", not "wrong format". */
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" && value !== "" ? value : undefined;
};

/** Never add a password here: it would be sent back to the browser. */
const answer = (result: Result<{ status: string }>, values?: FormState["values"]): FormState =>
  result.ok ? { status: result.data.status, values } : { error: result.error, values };

export async function signUpAction(lang: string, _: FormState, form: FormData): Promise<FormState> {
  const values = { displayName: text(form, "displayName"), email: text(form, "email") };
  const result = await handleBoundary("account.sign_up", async () =>
    signUp({ ...values, password: text(form, "password") }, await getRequestContext(known(lang))),
  );
  return answer(result, values);
}

export async function resendAction(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  return answer(
    await handleBoundary("account.resend_confirmation", () =>
      resendConfirmation(values, (task) =>
        after(async () => {
          await handleBoundary("account.send_confirmation", task);
        }),
      ),
    ),
    values,
  );
}

export async function confirmAction(lang: string, _: FormState, form: FormData): Promise<FormState> {
  const result = await handleBoundary("account.confirm_email", () =>
    confirmEmail({ tokenHash: text(form, "tokenHash") }),
  );
  if (result.ok && result.data.status === "confirmed") {
    redirect(`/${known(lang)}/sign-in?confirmed=1`);
  }
  return answer(result);
}

export async function signInAction(lang: string, _: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const result = await handleBoundary("account.sign_in", async () =>
    signIn({ ...values, password: text(form, "password") }, await getRequestContext(known(lang))),
  );
  if (result.ok && result.data.status === "signed_in") {
    redirect(safeReturnPath(text(form, "next")) ?? `/${known(lang)}`);
  }
  return answer(result, values);
}

export async function forgotPasswordAction(
  lang: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const values = { email: text(form, "email") };
  return answer(
    await handleBoundary("account.request_password_reset", async () =>
      requestPasswordReset(values, await getRequestContext(known(lang)), (task) =>
        after(async () => {
          await handleBoundary("account.send_password_reset", task);
        }),
      ),
    ),
    values,
  );
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  return answer(
    await handleBoundary("account.reset_password", () =>
      resetPassword({ tokenHash: text(form, "tokenHash"), password: text(form, "password") }),
    ),
  );
}

export async function signOutAction(lang: string): Promise<void> {
  const result = await handleBoundary("account.sign_out", signOut);
  redirect(result.ok ? `/${known(lang)}` : `/${known(lang)}/account?sign_out=failed`);
}
