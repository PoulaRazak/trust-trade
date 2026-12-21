// The second layer behind the approved-field list.
const SENSITIVE = [
  /\bBearer\s+\S+/i,
  /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/,
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]*:[^\s/@]+@/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /[A-Za-z0-9+_=-]{32,}/,
];

export const isSensitive = (value: string) => SENSITIVE.some((pattern) => pattern.test(value));
