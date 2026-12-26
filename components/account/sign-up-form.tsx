"use client";

import { useActionState } from "react";
import { UserText } from "@/components/ui/user-text";
import { ErrorSummary, fieldError } from "./error-summary";
import { SubmitButton, TextField } from "./form-parts";
import type { FormAction, FormMessages } from "./form-state";
import { Notice } from "./notice";
import { TextLink } from "./text-link";

type Labels = Record<
  | "displayName"
  | "displayNameHint"
  | "email"
  | "password"
  | "passwordHint"
  | "submit"
  | "sentTitle"
  | "sendAgain"
  | "signIn",
  string
> & {
  /** Before and after the address, which keeps its own text direction. */
  sentBody: string[];
};

export function SignUpForm({
  action,
  messages,
  labels,
  links,
}: {
  action: FormAction;
  messages: FormMessages;
  labels: Labels;
  links: { signIn: string; resend: string };
}) {
  const [state, submit] = useActionState(action, {});

  if (state.status === "check_email") {
    return (
      <Notice tone="success" title={labels.sentTitle} answer={state}>
        <p>
          {labels.sentBody[0]}
          <UserText>{state.values?.email ?? ""}</UserText>
          {labels.sentBody[1]}
        </p>
        <TextLink href={links.resend} label={labels.sendAgain} />
      </Notice>
    );
  }

  return (
    <form action={submit} noValidate className="flex flex-col gap-6">
      <ErrorSummary state={state} messages={messages} />
      {state.error?.fieldErrors?.email === "already_used" ? (
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <TextLink href={links.signIn} label={labels.signIn} />
          <TextLink href={links.resend} label={labels.sendAgain} />
        </div>
      ) : null}
      <TextField
        name="displayName"
        label={labels.displayName}
        hint={labels.displayNameHint}
        error={fieldError(state, messages, "displayName")}
        defaultValue={state.values?.displayName}
        autoComplete="nickname"
        dir="auto"
      />
      <TextField
        name="email"
        type="email"
        label={labels.email}
        error={fieldError(state, messages, "email")}
        defaultValue={state.values?.email}
        autoComplete="email"
        dir="ltr"
      />
      <TextField
        name="password"
        type="password"
        label={labels.password}
        hint={labels.passwordHint}
        error={fieldError(state, messages, "password")}
        autoComplete="new-password"
        dir="ltr"
      />
      <SubmitButton label={labels.submit} />
    </form>
  );
}
