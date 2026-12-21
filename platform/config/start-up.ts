import "server-only";
import { loadServerEnv } from "./env";

/**
 * The start-up check. A throw from `register` leaves Next running and answering 500,
 * so a bad setting ends the process (Spec FR-014).
 */
export function requireServerEnv() {
  try {
    return loadServerEnv();
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
    throw error;
  }
}
