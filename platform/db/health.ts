import "server-only";
import postgres, { type Sql } from "postgres";
import { loadServerEnv } from "@/platform/config";
import { toPublicError, type Result } from "@/platform/errors";
import { mapDbError } from "./errors";

const TIMEOUT_MS = 3000;

/** Uses its own connection, so giving up on a stalled check never affects other queries. */
export async function checkDatabase(): Promise<Result<void>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sql: Sql | undefined;
  try {
    sql = postgres(loadServerEnv().DATABASE_URL, { max: 1, connect_timeout: 3, onnotice: () => {} });
    await Promise.race([
      sql`select 1`,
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
    void sql?.end({ timeout: 0 }).catch(() => {});
  }
}
