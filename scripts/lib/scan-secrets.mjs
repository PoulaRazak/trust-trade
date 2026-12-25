// contracts/configuration-and-secrets.md. Reports file and pattern name only,
// never the matched value.
const MINIMUM_LENGTH = 8;
const PLACEHOLDER_PASSWORD = "PASSWORD";

/** Settings whose value must never reach a browser. */
export const SECRET_SETTINGS = [
  "DATABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "ATTEMPT_HASH_KEY",
  "TT_SECRET_SENTINEL",
];

const PATTERNS = {
  "private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  "connection string with a password":
    /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s:/@'"`]*:([^\s/@'"`]+)@/g,
  "Supabase secret key": /\bsb_secret_[\w-]{16,}/g,
  token: /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/g,
};

/** @param {{ value: string | undefined }} needle */
export const isUsable = ({ value }) => (value?.length ?? 0) >= MINIMUM_LENGTH;

/**
 * @param {{ path: string, content: string }[]} files
 * @param {{ name: string, value: string | undefined }[]} needles
 */
export function findValues(files, needles) {
  const usable = needles.filter(isUsable);
  return files.flatMap(({ path, content }) =>
    usable
      .filter(({ value }) => content.includes(value))
      .map(({ name }) => ({ file: path, pattern: name })),
  );
}

/**
 * @param {string} log output of `git log -p`
 * @param {string} [sentinel]
 */
export function scanHistory(log, sentinel) {
  const found = new Map();
  const report = (file, pattern) => found.set(`${file} ${pattern}`, { file, pattern });
  let file = "(commit message)";

  for (const line of log.split("\n")) {
    const header = line.match(/^diff --git a\/.* b\/(.*)$/);
    if (header) file = header[1];
    else if (line.startsWith("commit ")) file = "(commit message)";

    if (sentinel && sentinel.length >= MINIMUM_LENGTH && line.includes(sentinel)) {
      report(file, "TT_SECRET_SENTINEL");
    }
    for (const [name, pattern] of Object.entries(PATTERNS)) {
      for (const match of line.matchAll(pattern)) {
        if (match[1] !== PLACEHOLDER_PASSWORD) report(file, name);
      }
    }
  }
  return [...found.values()];
}
