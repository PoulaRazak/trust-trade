"use client";

import { useActionState } from "react";
import { ErrorSummary, fieldError } from "./error-summary";
import { SubmitButton, TextField } from "./form-parts";
import type { FormAction, FormMessages } from "./form-state";
import { Notice } from "./notice";
import { TextLink } from "./text-link";

type Labels = Record<
  | "newPassword"
  | "passwordHint"
  | "submit"
  | "changedTitle"
  | "changedBody"
  | "invalidTitle"
  | "invalidBody"
  | "justChanged"
  | "askAgain"
  | "signIn",
  string
>;

export function ResetPasswordForm({
  action,
  messages,
  tokenHash,
  linkValid,
  labels,
  links,
}: {
  action: FormAction;
  messages: FormMessages;
  tokenHash: string;
  linkValid: boolean;
  labels: Labels;
  links: { forgot: string; signIn: string };
}) {
  const [state, submit] = useActionState(action, {});

  // The answer comes before `linkValid`: without JavaScript the page is built again after
  // the form is sent, and by then a successful reset has used the link up.
  if (state.status === "changed") {
    return (
      <Notice tone="success" title={labels.changedTitle} answer={state}>
        <p>{labels.changedBody}</p>
        <TextLink href={links.signIn} label={labels.signIn} />
      </Notice>
    );
  }
  if (state.status === "link_invalid" || (!linkValid && !state.error)) {
    return (
      <Notice tone="error" title={labels.invalidTitle} answer={state}>
        <p>{labels.invalidBody}</p>
        <TextLink href={links.forgot} label={labels.askAgain} />
        <p>{labels.justChanged}</p>
        <TextLink href={links.signIn} label={labels.signIn} />
      </Notice>
    );
  }

  return (
    <form action={submit} noValidate className="flex flex-col gap-6">
      <ErrorSummary state={state} messages={messages} />
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <TextField
        name="password"
        type="password"
        label={labels.newPassword}
        hint={labels.passwordHint}
        error={fieldError(state, messages, "password")}
        autoComplete="new-password"
        dir="ltr"
      />
      <SubmitButton label={labels.submit} />
    </form>
  );
}
