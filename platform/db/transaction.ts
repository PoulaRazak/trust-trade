import "server-only";
import type { Sql } from "postgres";
import { getSql } from "./client";
import { mapDbError } from "./errors";

/** Commits when `fn` returns and rolls back on any throw. Failures arrive as `AppError`. */
export async function withTransaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T> {
  try {
    // The driver's TransactionSql type loses the tagged-template call signature.
    return (await getSql().begin((tx) => fn(tx as unknown as Sql))) as T;
  } catch (error) {
    throw mapDbError(error);
  }
}
