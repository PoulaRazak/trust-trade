import { z } from "zod";
import type { FieldCode, Result } from "@/platform/errors";
import { fieldCode } from "./codes";

/**
 * Parses input at a module boundary. Text is returned exactly as given, or rejected.
 * The top level is made strict here; nested objects use `z.strictObject`.
 */
export function parseInput<S extends z.ZodType>(schema: S, raw: unknown): Result<z.infer<S>> {
  const strict = schema instanceof z.ZodObject ? schema.strict() : schema;
  // `reportInput` tells a missing value from a wrong one. The input is never returned.
  const parsed = strict.safeParse(raw, { reportInput: true });
  if (parsed.success) return { ok: true, data: parsed.data as z.infer<S> };

  // A Map, because assigning a field named `__proto__` to an object would lose it.
  const fieldErrors = new Map<string, FieldCode>();
  for (const issue of parsed.error.issues) {
    // Unknown and invalid keys are reported on their parent: the key itself is user input.
    const keys = issue.code === "invalid_key" ? issue.path.slice(0, -1) : issue.path;
    const path = keys.map(String).join(".") || "_root";
    if (!fieldErrors.has(path)) fieldErrors.set(path, fieldCode(issue));
  }
  return {
    ok: false,
    error: { kind: "invalid_input", fieldErrors: Object.fromEntries(fieldErrors) },
  };
}
