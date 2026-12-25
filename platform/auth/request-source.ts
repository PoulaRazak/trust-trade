import "server-only";
import { headers } from "next/headers";
import { loadServerEnv } from "@/platform/config";

/**
 * Where a request comes from, for the limits in FR-012. Reads only the header the host is
 * trusted to set. In a list, the last entry is the one the nearest proxy added.
 */
export async function requestSource(): Promise<string> {
  const { CLIENT_IP_HEADER } = loadServerEnv();
  const value = CLIENT_IP_HEADER && (await headers()).get(CLIENT_IP_HEADER);
  return (value && value.split(",").at(-1)?.trim()) || "unknown";
}
