import type { FieldName, FormMessages, FormState } from "./form-state";
import { Notice } from "./notice";

const FIELDS = ["displayName", "email", "password"] as const;

export const fieldError = (state: FormState, messages: FormMessages, name: FieldName) => {
  const code = state.error?.fieldErrors?.[name];
  return code && messages.fields[name][code];
};

/** Every problem with the last answer, each linked to its field. */
export function ErrorSummary({ state, messages }: { state: FormState; messages: FormMessages }) {
  if (state.status === "wait") {
    return (
      <Notice tone="error" title={messages.wait.title} answer={state}>
        <p>{messages.wait.body}</p>
      </Notice>
    );
  }
  if (!state.error) return null;
  const names = FIELDS.filter((name) => fieldError(state, messages, name));
  if (names.length === 0) {
    return <Notice tone="error" title={messages.errors[state.error.kind]} answer={state} />;
  }
  return (
    <Notice tone="error" title={messages.summary} answer={state}>
      <ul className="flex flex-col gap-1">
        {names.map((name) => (
          <li key={name}>
            <a href={`#${name}`} className="rounded-sm underline underline-offset-4">
              {fieldError(state, messages, name)}
            </a>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
