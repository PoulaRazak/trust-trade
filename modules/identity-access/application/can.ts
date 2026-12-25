import type { CurrentUser } from "../contracts";

type Actor = CurrentUser | null;
type Resource = { ownerId: string };
type Rule = (actor: Actor, resource: Resource) => boolean;

/** Every allowed action. Anything that is not listed is refused (FR-014). */
const RULES = new Map<string, Rule>([
  ["account.read", (actor, { ownerId }) => actor?.role === "user" && actor.id === ownerId],
]);

export const can = (actor: Actor, action: string, resource: Resource): boolean =>
  RULES.get(action)?.(actor, resource) ?? false;
