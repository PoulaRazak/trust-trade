import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ErrorSummary } from "@/components/account/error-summary";
import { formMessages } from "@/components/account/form-state";
import { TextField } from "@/components/account/form-parts";
import en from "@/i18n/dictionaries/en.json";
import { ERROR_KINDS } from "@/platform/errors";

const messages = formMessages(en);
const summary = (state: Parameters<typeof ErrorSummary>[0]["state"]) => (
  <ErrorSummary state={state} messages={messages} />
);

test("the summary links each problem to its field and takes the focus each time", () => {
  const error = { kind: "invalid_input" as const, fieldErrors: { email: "already_used" as const, password: "invalid_option" as const } };
  const { rerender } = render(summary({ error }));
  const alert = screen.getByRole("alert");
  expect(document.activeElement).toBe(alert);
  expect(screen.getByRole("link", { name: en.account.fieldErrors.email.alreadyUsed }).getAttribute("href")).toBe("#email");
  expect(screen.getByRole("link", { name: en.forms.validation.invalidOption }).getAttribute("href")).toBe("#password");
  alert.blur();
  rerender(summary({ error }));
  expect(document.activeElement).toBe(alert);
});

test("nothing is shown before the first answer", () => {
  expect(render(summary({})).container.childElementCount).toBe(0);
});

test("every error kind has a message", () => {
  for (const kind of ERROR_KINDS) expect(messages.errors[kind], kind).toBeTruthy();
});

test("a field is tied to its hint and its error", () => {
  render(<TextField name="email" label="E" hint="H" error="X" />);
  const input = screen.getByLabelText("E");
  expect(input.getAttribute("aria-describedby")).toBe("email-hint email-error");
  expect(input.getAttribute("aria-invalid")).toBe("true");
});
