import type { z } from "zod";
import type { FieldCode } from "@/platform/errors";

/** contracts/errors-and-validation.md, mapping from Zod issues to field codes. */
export function fieldCode(issue: z.core.$ZodIssue): FieldCode {
  const missing = issue.input === undefined;
  switch (issue.code) {
    case "invalid_type":
      return missing ? "required" : "invalid_format";
    case "invalid_value":
      return missing ? "required" : "invalid_option";
    case "too_small":
      return "too_short";
    case "too_big":
      return "too_long";
    default:
      return "invalid_format";
  }
}
