// data-model.md, Error Kind. The set is fixed: adding a kind needs a spec change
// and a dictionary entry in both languages.
const KINDS = {
  invalid_input: { messageKey: "errors.invalidInput", status: 400, logLevel: "warn" },
  not_signed_in: { messageKey: "errors.notSignedIn", status: 401, logLevel: "info" },
  not_allowed: { messageKey: "errors.notAllowed", status: 403, logLevel: "warn" },
  not_found: { messageKey: "errors.notFound", status: 404, logLevel: "info" },
  conflict: { messageKey: "errors.conflict", status: 409, logLevel: "info" },
  temporarily_unavailable: {
    messageKey: "errors.temporarilyUnavailable",
    status: 503,
    logLevel: "error",
  },
  unexpected: { messageKey: "errors.unexpected", status: 500, logLevel: "error" },
} as const;

export type ErrorKind = keyof typeof KINDS;
export const ERROR_KINDS = Object.keys(KINDS) as ErrorKind[];

export const FIELD_CODES = [
  "required",
  "too_short",
  "too_long",
  "invalid_format",
  "invalid_option",
  "reserved",
  "already_used",
  "same_as_current",
] as const;
export type FieldCode = (typeof FIELD_CODES)[number];

export const statusFor = (kind: ErrorKind) => KINDS[kind].status;
export const messageKeyFor = (kind: ErrorKind) => KINDS[kind].messageKey;
export const logLevelFor = (kind: ErrorKind) => KINDS[kind].logLevel;

export function fieldKeyFor(code: FieldCode) {
  const camel = code.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());
  return `forms.validation.${camel}`;
}
