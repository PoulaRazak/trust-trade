import "server-only";
import { z } from "zod";

const oneOf = <const T extends readonly string[]>(values: T) => ({
  schema: z.enum(values),
  reason: `not one of ${values.join(", ")}`,
});

const appEnv = oneOf(["local", "preview", "production"]);
const logLevel = oneOf(["debug", "info", "warn", "error"]);

const isPostgresUrl = (value: string) =>
  URL.canParse(value) && ["postgres:", "postgresql:"].includes(new URL(value).protocol);

const isUrlWith = (value: string, ...protocols: string[]) =>
  URL.canParse(value) && protocols.includes(new URL(value).protocol);

const settings = z.object({ // allow-transform: process.env holds many other keys
  APP_ENV: appEnv.schema,
  DATABASE_URL: z.string().refine(isPostgresUrl),
  LOG_LEVEL: logLevel.schema.default("info"), // allow-transform: a setting, not user content
  SUPABASE_URL: z.string().refine((value) => isUrlWith(value, "http:", "https:")),
  SUPABASE_PUBLISHABLE_KEY: z.string(),
  ATTEMPT_HASH_KEY: z.string().min(32),
  /** The one header trusted to hold the visitor's address. Its name depends on the host. */
  CLIENT_IP_HEADER: z.string().regex(/^[a-z0-9-]+$/i).optional(),
});

const schema = settings.superRefine((env, context) => {
  if (env.APP_ENV !== "local" && !env.CLIENT_IP_HEADER) {
    context.addIssue({ code: "custom", path: ["CLIENT_IP_HEADER"] });
  }
  // Passwords are sent to it.
  if (env.APP_ENV !== "local" && !isUrlWith(env.SUPABASE_URL, "https:")) {
    context.addIssue({ code: "custom", path: ["SUPABASE_URL"] });
  }
});

export type ServerEnv = z.infer<typeof settings>;
type Name = keyof ServerEnv;

// Fixed reasons, so a setting's value can never reach the message.
const REASONS: Record<Name, string> = {
  APP_ENV: appEnv.reason,
  DATABASE_URL: "not a postgres URL",
  LOG_LEVEL: logLevel.reason,
  SUPABASE_URL: "not an https URL (http is allowed only in local)",
  SUPABASE_PUBLISHABLE_KEY: "not text",
  ATTEMPT_HASH_KEY: "shorter than 32 characters",
  CLIENT_IP_HEADER: "not a header name",
};

let cached: ServerEnv | undefined;

export function loadServerEnv(): ServerEnv {
  if (cached) return cached;

  // An empty value counts as not set.
  const raw: Partial<Record<Name, string>> = {
    APP_ENV: process.env.APP_ENV || undefined,
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    LOG_LEVEL: process.env.LOG_LEVEL || undefined,
    SUPABASE_URL: process.env.SUPABASE_URL || undefined,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || undefined,
    ATTEMPT_HASH_KEY: process.env.ATTEMPT_HASH_KEY || undefined,
    CLIENT_IP_HEADER: process.env.CLIENT_IP_HEADER || undefined,
  };
  const parsed = schema.safeParse(raw);
  if (parsed.success) return (cached = parsed.data);

  const problems = new Set(
    parsed.error.issues.map((issue) => {
      const name = issue.path[0] as Name;
      return `${name}: ${raw[name] === undefined ? "missing" : `invalid ${REASONS[name]}`}`;
    }),
  );
  throw new Error(`Invalid server settings. ${[...problems].join("; ")}`);
}
