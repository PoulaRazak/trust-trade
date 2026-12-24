import "server-only";
import postgres, { type Sql } from "postgres";
import { loadServerEnv } from "@/platform/config";

let sql: Sql | undefined;

/** The connection is created on first use, so importing this never connects. */
export function getSql(): Sql {
  return (sql ??= postgres(loadServerEnv().DATABASE_URL, {
    connect_timeout: 3,
    onnotice: () => {},
  }));
}

export async function closeSql() {
  const current = sql;
  sql = undefined;
  await current?.end({ timeout: 3 });
}
