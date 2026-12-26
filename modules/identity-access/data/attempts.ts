import type { Sql } from "postgres";
import { hashAttemptKey } from "@/platform/auth";
import { withTransaction } from "@/platform/db";
import { run } from "./run";

export type AttemptKind =
  | "sign_in"
  | "sign_up"
  | "confirmation_email"
  | "reset_address"
  | "reset_source";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** Seconds since each of the newest attempts, newest first. */
type Ages = number[];

const atMost = (count: number, seconds: number) => (ages: Ages) =>
  ages.length >= count && ages[count - 1] < seconds;

// data-model.md, Attempt. True when the next attempt must wait.
const LIMITS: Record<AttemptKind, ((ages: Ages) => boolean)[]> = {
  // 5 failures within 15 minutes, then 15 minutes counted from the last one.
  sign_in: [
    (ages) => ages.length >= 5 && ages[4] - ages[0] <= 15 * MINUTE && ages[0] < 15 * MINUTE,
  ],
  sign_up: [atMost(10, HOUR)],
  confirmation_email: [atMost(1, MINUTE), atMost(5, HOUR)],
  reset_address: [atMost(1, MINUTE), atMost(5, HOUR)],
  reset_source: [atMost(10, HOUR)],
};
const NEWEST = 10;

async function newestAges(tx: Sql, kind: AttemptKind, key: Buffer): Promise<Ages> {
  const rows = await tx`
    select extract(epoch from clock_timestamp() - attempted_at)::float8 as age
    from internal.auth_attempt where kind = ${kind} and key_hash = ${key}
    order by attempted_at desc limit ${NEWEST}`;
  return rows.map((row) => row.age);
}

const addressHash = (email: string) => hashAttemptKey("address", [email]);

export type Attempt = { undo: () => Promise<void> };

/**
 * Counts an attempt before it happens, one at a time per key, so parallel guesses can't
 * slip past. Returns null when the limit is reached; a refused attempt is not counted,
 * so the wait ends by itself. `undo` removes an attempt that must not count. For `sign_in`
 * the first part is the address.
 */
export async function beginAttempt(kind: AttemptKind, parts: string[]): Promise<Attempt | null> {
  const key = hashAttemptKey(kind, parts);
  const address = kind === "sign_in" ? addressHash(parts[0]) : null;
  const id = await withTransaction(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${key.toString("hex")}, 0))`;
    const ages = await newestAges(tx, kind, key);
    if (LIMITS[kind].some((reached) => reached(ages))) return null;
    const [row] = await tx`
      insert into internal.auth_attempt (kind, key_hash, address_hash, attempted_at)
      values (${kind}, ${key}, ${address}, clock_timestamp()) returning id`;
    return row.id as string;
  });
  if (id === null) return null;
  return {
    undo: async () => {
      await run((sql) => sql`delete from internal.auth_attempt where id = ${id}`);
    },
  };
}

/** Ends the wait of an address, from every source (Spec 004 FR-007). */
export async function clearSignInAttempts(email: string) {
  await run(
    (sql) => sql`
      delete from internal.auth_attempt
      where kind = 'sign_in' and address_hash = ${addressHash(email)}`,
  );
}
