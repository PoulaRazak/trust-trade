import "server-only";
import { toPublicError, type Result } from "@/platform/errors";
import { getSql } from "./client";
import { mapDbError } from "./errors";

const TIMEOUT_MS = 3000;

export async function checkDatabase(): Promise<Result<void>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      getSql()`select 1`,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(Object.assign(new Error("timeout"), { code: "CONNECT_TIMEOUT" })),
          TIMEOUT_MS,
        );
      }),
    ]);
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: toPublicError(mapDbError(error)) };
  } finally {
    clearTimeout(timer);
  }
}
