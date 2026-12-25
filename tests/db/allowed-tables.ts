/**
 * Tables permitted in `public`. A Spec that creates a table adds its name here, in the same
 * change as the migration and the table's Row Level Security policy. Editing this list is a
 * scope check (Constitution II, III, VIII).
 */
export const ALLOWED_TABLES: string[] = ["user_profile"];

/** Tables outside `public`: ours in `internal`, and the test copy of Supabase's own table. */
export const ALLOWED_PRIVATE_TABLES = [
  "auth.users",
  "internal.auth_attempt",
  "internal.session_activity",
];
