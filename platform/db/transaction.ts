import "server-only";
import type { Sql } from "postgres";
import { AppError } from "@/platform/errors";
import { getSql } from "./client";
import { mapDbError } from "./errors";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Reads on behalf of one person. The server connects as the table owner, which skips Row
 * Level Security, so this switches to the `authenticated` role until the transaction ends.
 */
export async function withUserTransaction<T>(
  userId: string,
  fn: (tx: Sql) => Promise<T>,
): Promise<T> {
  if (!UUID.test(userId)) throw new AppError("unexpected");
  return withTransaction(async (tx) => {
    const claims = JSON.stringify({ sub: userId, role: "authenticated" });
    await tx`select set_config('request.jwt.claims', ${claims}, true)`;
    await tx`set local role authenticated`;
    return fn(tx);
  });
}

/** Commits when `fn` returns and rolls back on any throw. Failures arrive as `AppError`. */
export async function withTransaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T> {
  try {
    // The driver's TransactionSql type loses the tagged-template call signature.
    return (await getSql().begin((tx) => fn(tx as unknown as Sql))) as T;
  } catch (error) {
    throw mapDbError(error);
  }
}
