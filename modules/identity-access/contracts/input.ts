import { z } from "zod";

// data-model.md, Validation. Schemas never change what a person entered.

const NAME_MIN = 2;
const NAME_MAX = 50;
const EMAIL_MAX = 254;
const PASSWORD_MIN = 8;
/** bcrypt ignores anything longer, so it is refused instead of silently cut. */
const PASSWORD_MAX_BYTES = 72;

/** Control characters, and marks that hide or reorder text and so can disguise a name. */
const HIDDEN = /[\p{Cc}\u061C\u200B\u200E\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/u;

const characters = (value: string) => [...value].length;

const tooSmall = (minimum: number) =>
  ({ code: "too_small", minimum, inclusive: true, origin: "string" }) as const;
const tooBig = (maximum: number) =>
  ({ code: "too_big", maximum, inclusive: true, origin: "string" }) as const;

export const displayName = z.string().superRefine((value, context) => {
  if (HIDDEN.test(value)) context.addIssue({ code: "custom" });
  else if (characters(value.trim()) < NAME_MIN) context.addIssue(tooSmall(NAME_MIN)); // allow-transform: measured, not changed
  else if (characters(value) > NAME_MAX) context.addIssue(tooBig(NAME_MAX));
});

/** Spaces around the address are allowed here: `normalizeEmail` removes them afterwards. */
const email = z.string().superRefine((value, context) => {
  const address = value.trim(); // allow-transform: measured, not changed
  if (address.length > EMAIL_MAX) context.addIssue(tooBig(EMAIL_MAX));
  else if (!z.email().safeParse(address).success) context.addIssue({ code: "custom" });
});

const newPassword = z.string().superRefine((value, context) => {
  if (characters(value) < PASSWORD_MIN) context.addIssue(tooSmall(PASSWORD_MIN));
  else if (new TextEncoder().encode(value).length > PASSWORD_MAX_BYTES) {
    context.addIssue(tooBig(PASSWORD_MAX_BYTES));
  }
});

export const signUpInput = z.strictObject({ displayName, email, password: newPassword });
export const resendInput = z.strictObject({ email });
export const signInInput = z.strictObject({ email, password: z.string().min(1) });
/** The single-use token in the address of a confirmation or reset link. */
export const tokenInput = z.strictObject({ tokenHash: z.string().regex(/^[\w-]{1,200}$/) });
export const resetRequestInput = z.strictObject({ email });
export const newPasswordInput = z.strictObject({ password: newPassword });
