import type { Dictionary } from "@/i18n/dictionaries";
import {
  ERROR_KINDS,
  FIELD_CODES,
  fieldKeyFor,
  messageKeyFor,
  type FieldCode,
  type PublicError,
} from "@/platform/errors";

export type FieldName = "displayName" | "email" | "password";

/** What an account form gets back. A password is never part of it. */
export type FormState = {
  status?: string;
  error?: PublicError;
  values?: { displayName?: string; email?: string };
};

export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

/** Resolved on the server, so the browser gets no more than its form needs. */
export type FormMessages = {
  summary: string;
  wait: { title: string; body: string };
  fields: Record<FieldName, Record<FieldCode, string>>;
  errors: Record<PublicError["kind"], string>;
};

const last = (key: string) => key.split(".").at(-1)!;

export function formMessages({ account, forms, errors }: Dictionary): FormMessages {
  // A message made for the field, or else the general one for that code.
  const field = (name: FieldName) => {
    const messages: Record<string, string> = { ...forms.validation, ...account.fieldErrors[name] };
    return Object.fromEntries(
      FIELD_CODES.map((code) => [code, messages[last(fieldKeyFor(code))]]),
    ) as Record<FieldCode, string>;
  };
  const general: Record<string, string> = errors;
  return {
    summary: account.summary,
    wait: account.wait,
    fields: { displayName: field("displayName"), email: field("email"), password: field("password") },
    errors: Object.fromEntries(
      ERROR_KINDS.map((kind) => [kind, general[last(messageKeyFor(kind))]]),
    ) as FormMessages["errors"],
  };
}
