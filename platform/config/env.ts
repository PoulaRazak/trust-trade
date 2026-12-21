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

const schema = z.object({ // allow-transform: process.env holds many other keys
  APP_ENV: appEnv.schema,
  DATABASE_URL: z.string().refine(isPostgresUrl),
  LOG_LEVEL: logLevel.schema.default("info"), // allow-transform: a setting, not user content
});

export type ServerEnv = z.infer<typeof schema>;
type Name = keyof ServerEnv;

// Fixed reasons, so a setting's value can never reach the message.
const REASONS: Record<Name, string> = {
  APP_ENV: appEnv.reason,
  DATABASE_URL: "not a postgres URL",
  LOG_LEVEL: logLevel.reason,
};

let cached: ServerEnv | undefined;

export function loadServerEnv(): ServerEnv {
  if (cached) return cached;

  // An empty value counts as not set.
  const raw: Partial<Record<Name, string>> = {
    APP_ENV: process.env.APP_ENV || undefined,
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    LOG_LEVEL: process.env.LOG_LEVEL || undefined,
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
