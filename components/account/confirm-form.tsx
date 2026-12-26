"use client";

import { useActionState } from "react";
import { ErrorSummary } from "./error-summary";
import { SubmitButton } from "./form-parts";
import type { FormAction, FormMessages } from "./form-state";
import { Notice } from "./notice";
import { TextLink } from "./text-link";

/** Opening the link does nothing by itself: mail scanners open links too. */
export function ConfirmForm({
  action,
  messages,
  tokenHash,
  labels,
  resendHref,
}: {
  action: FormAction;
  messages: FormMessages;
  tokenHash: string;
  labels: Record<"body" | "submit" | "invalidTitle" | "invalidBody" | "sendAgain", string>;
  resendHref: string;
}) {
  const [state, submit] = useActionState(action, {});

  if (state.status === "link_invalid") {
    return (
      <Notice tone="error" title={labels.invalidTitle} answer={state}>
        <p>{labels.invalidBody}</p>
        <TextLink href={resendHref} label={labels.sendAgain} />
      </Notice>
    );
  }

  return (
    <form action={submit} className="flex flex-col gap-6">
      <ErrorSummary state={state} messages={messages} />
      <p>{labels.body}</p>
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <SubmitButton label={labels.submit} />
    </form>
  );
}
