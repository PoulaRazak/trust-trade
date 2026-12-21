import { SECURITY_EVENTS, type LogFields, type SecurityEvent } from "./fields";
import { write } from "./logger";

/** Records that something happened, never who did it or what they tried to read. */
export function logSecurityEvent(name: SecurityEvent, fields?: LogFields) {
  if (!SECURITY_EVENTS.includes(name)) {
    write("error", "logging.unknown_security_event");
    return;
  }
  write("warn", name, { ...fields, securityEvent: name });
}
