"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { FormField } from "@/components/ui/form-field";

type InputProps = Pick<ComponentProps<"input">, "type" | "autoComplete" | "defaultValue" | "dir">;

export function TextField({
  name,
  label,
  hint,
  error,
  ...input
}: InputProps & { name: string; label: string; hint?: string; error?: string }) {
  return (
    <FormField id={name} label={label} hint={hint} error={error}>
      <input
        {...input}
        name={name}
        aria-required
        className="w-full rounded-sm border border-border bg-background px-3 py-2"
      />
    </FormField>
  );
}

export function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="self-start rounded-sm bg-foreground px-5 py-2 font-medium text-background disabled:opacity-60"
    >
      {label}
    </button>
  );
}
