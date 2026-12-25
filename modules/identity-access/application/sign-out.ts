import { closeSession } from "../data/sessions";

export async function signOut(): Promise<{ status: "signed_out" }> {
  await closeSession();
  return { status: "signed_out" };
}
