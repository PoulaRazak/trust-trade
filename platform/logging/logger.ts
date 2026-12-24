import { CALLER_FIELDS, EVENT_NAME, LEVELS, type Level, type LogFields } from "./fields";
import { isSensitive } from "./redact";

type Settings = { level: Level; environment?: "local" | "preview" | "production" };

// On globalThis because instrumentation, which configures it, can be bundled
// apart from the code that logs.
const store = globalThis as typeof globalThis & { __ttLogSettings?: Settings };

/** Called at start-up, so the kernel does not import `platform/config`. */
export function configureLogger(settings: Settings) {
  store.__ttLogSettings = settings;
}

const MAX_LENGTH = 200;
const clean = (value: string) =>
  isSensitive(value) ? "[redacted]" : value.slice(0, MAX_LENGTH);

function build(level: Level, event: string, fields: LogFields, environment?: string) {
  const entry: Record<string, unknown> = {
    time: new Date().toISOString(),
    level,
    event: EVENT_NAME.test(event) && event.length <= 80 ? clean(event) : "[invalid]",
  };
  if (environment) entry.environment = environment;

  let dropped = 0;
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (!Object.hasOwn(CALLER_FIELDS, key)) {
      dropped++;
      continue;
    }
    if (!CALLER_FIELDS[key](value)) entry[key] = "[invalid]";
    // A request identifier is a validated UUID, which would otherwise look like a token.
    else entry[key] = typeof value === "string" && key !== "requestId" ? clean(value) : value;
  }
  if (dropped) entry.droppedFieldCount = dropped;
  return entry;
}

/** `preset` wins over `fields`. They are merged here so that even a throwing getter is caught. */
export function write(level: Level, event: string, fields?: LogFields, preset?: LogFields) {
  try {
    const { level: lowest, environment } = store.__ttLogSettings ?? { level: "info" };
    if (LEVELS.indexOf(level) < LEVELS.indexOf(lowest)) return;
    console.log(JSON.stringify(build(level, event, { ...fields, ...preset }, environment)));
  } catch {
    // A logging failure never fails the request.
    try {
      console.error('{"level":"error","event":"logging.failed"}');
    } catch {}
  }
}

export type Logger = Record<Level, (event: string, fields?: LogFields) => void>;

export const createLogger = (preset: LogFields = {}): Logger =>
  Object.fromEntries(
    LEVELS.map((level) => [
      level,
      (event: string, fields?: LogFields) => write(level, event, fields, preset),
    ]),
  ) as Logger;

export const logger = createLogger();
