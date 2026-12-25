/** Two spellings of one address are one account (FR-007). Runs after validation. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();
