"use client";

import { useActionState } from "react";
import { ErrorSummary, fieldError } from "./error-summary";
import { SubmitButton, TextField } from "./form-parts";
import type { FormAction, FormMessages } from "./form-state";
import { Notice } from "./notice";
import { TextLink } from "./text-link";

type Labels = Record<
  | "email"
  | "password"
  | "submit"
  | "rejectedTitle"
  | "rejectedBody"
  | "confirmFirstTitle"
  | "confirmFirstBody"
  | "sendAgain",
  string
>;

export function SignInForm({
  action,
  messages,
  labels,
  next,
  resendHref,
}: {
  action: FormAction;
  messages: FormMessages;
  labels: Labels;
  next: string | null;
  resendHref: string;
}) {
  const [state, submit] = useActionState(action, {});

  return (
    <form action={submit} noValidate className="flex flex-col gap-6">
      <ErrorSummary state={state} messages={messages} />
      {state.status === "rejected" ? (
        <Notice tone="error" title={labels.rejectedTitle} answer={state}>
          <p>{labels.rejectedBody}</p>
        </Notice>
      ) : null}
      {state.status === "confirm_first" ? (
        <Notice tone="error" title={labels.confirmFirstTitle} answer={state}>
          <p>{labels.confirmFirstBody}</p>
          <TextLink href={resendHref} label={labels.sendAgain} />
        </Notice>
      ) : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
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
        error={fieldError(state, messages, "password")}
        autoComplete="current-password"
        dir="ltr"
      />
      <SubmitButton label={labels.submit} />
    </form>
  );
}
