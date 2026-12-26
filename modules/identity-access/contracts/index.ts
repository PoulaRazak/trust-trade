import type { Result } from "@/platform/errors";

export type Lang = "ar" | "en";

/** Where a request comes from. Built on the server, never taken from a form. */
export type Context = { source: string; lang: Lang };

/** Server only: never sent to the browser. */
export type CurrentUser = { id: string; role: "user" };

export type OwnAccount = { displayName: string; email: string; createdAt: Date };

export type SignUpResult = Result<{ status: "check_email" | "wait" }>;
export type ResendResult = Result<{ status: "check_email" }>;
export type ConfirmResult = Result<{ status: "confirmed" | "link_invalid" }>;
export type SignInResult = Result<{
  status: "signed_in" | "rejected" | "confirm_first" | "wait";
}>;
export type ResetRequestResult = Result<{ status: "check_email" }>;
export type ResetPasswordResult = Result<{ status: "changed" | "link_invalid" }>;
