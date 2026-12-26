import type { Sql } from "postgres";
import { getSql, mapDbError } from "@/platform/db";

/** One query outside a transaction. Failures arrive as `AppError`. */
export async function run<T>(query: (sql: Sql) => Promise<T>): Promise<T> {
  try {
    return await query(getSql());
  } catch (error) {
    throw mapDbError(error);
  }
}
