import "server-only";
import { createHmac } from "node:crypto";
import { loadServerEnv } from "@/platform/config";

/** A keyed hash, so stored attempts never hold an address or a source (FR-022). */
export const hashAttemptKey = (kind: string, parts: string[]) =>
  createHmac("sha256", loadServerEnv().ATTEMPT_HASH_KEY)
    .update(JSON.stringify([kind, ...parts]))
    .digest();
