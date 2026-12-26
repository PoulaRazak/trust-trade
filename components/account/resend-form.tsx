"use client";

import { useActionState } from "react";
import { ErrorSummary, fieldError } from "./error-summary";
import { SubmitButton, TextField } from "./form-parts";
import type { FormAction, FormMessages } from "./form-state";
import { Notice } from "./notice";

export function ResendForm({
  action,
  messages,
  labels,
}: {
  action: FormAction;
  messages: FormMessages;
  labels: { email: string; submit: string; sentTitle: string; sentBody: string };
}) {
  const [state, submit] = useActionState(action, {});

  if (state.status === "check_email") {
    return (
      <Notice tone="success" title={labels.sentTitle} answer={state}>
        <p>{labels.sentBody}</p>
      </Notice>
    );
  }

  return (
    <form action={submit} noValidate className="flex flex-col gap-6">
      <ErrorSummary state={state} messages={messages} />
      <TextField
        name="email"
        type="email"
        label={labels.email}
        error={fieldError(state, messages, "email")}
        defaultValue={state.values?.email}
        autoComplete="email"
        dir="ltr"
      />
      <SubmitButton label={labels.submit} />
    </form>
  );
}
