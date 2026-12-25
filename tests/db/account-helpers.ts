import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import { connect, databaseUrl } from "./helpers";

// For tests that use the real local stack: database, sign-in service and inbox. Every
// address is unique, and `cleanUp` removes the accounts and attempts a test made.

/** One simulated browser: its cookies, and the address its requests come from. */
export type Browser = { jar: Map<string, string>; source: string };
export const newBrowser = (source: string = randomUUID()): Browser => ({ jar: new Map(), source });

let current = newBrowser();
export const useBrowser = (browser: Browser) => void (current = browser);

/** Stands in for `next/headers`. */
export const nextHeaders = {
  headers: async () => new Headers({ "x-test-source": current.source }),
  cookies: async () => ({
    getAll: () => [...current.jar].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string, options?: { maxAge?: number }) =>
      void (value && options?.maxAge !== 0 ? current.jar.set(name, value) : current.jar.delete(name)),
    delete: (name: string) => void current.jar.delete(name),
  }),
};

const isLocal = (url: string) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
let inbox = "";

export function useLocalStack() {
  const status = execSync("npx --no-install supabase status -o env --agent no", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const value = (name: string) => status.match(new RegExp(`^${name}="?([^"\\r\\n]+)"?`, "m"))?.[1] ?? "";
  inbox = value("MAILPIT_URL");
  if (![value("API_URL"), inbox].every((url) => URL.canParse(url) && isLocal(url))) {
    throw new Error("Account tests run against the local stack only. Run `npm run db:start`.");
  }
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("DATABASE_URL", databaseUrl());
  vi.stubEnv("SUPABASE_URL", value("API_URL"));
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", value("PUBLISHABLE_KEY"));
  vi.stubEnv("CLIENT_IP_HEADER", "x-test-source");
}

const RUN = randomUUID().slice(0, 8);
export const newEmail = () => `${RUN}-${randomUUID().slice(0, 8)}@example.test`;

export type Mail = { Subject: string; HTML: string; tokenHash: string };

/** Newest first. Waits until there are at least `count`. */
export async function mails(email: string, count = 1): Promise<Mail[]> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const query = encodeURIComponent(`to:"${email}"`);
    const { messages } = await (await fetch(`${inbox}/api/v1/search?query=${query}`)).json();
    if (messages.length >= count) {
      return Promise.all(
        messages.map(async ({ ID }: { ID: string }) => {
          const mail = await (await fetch(`${inbox}/api/v1/message/${ID}`)).json();
          return { ...mail, tokenHash: mail.HTML.match(/token_hash=([\w-]+)/)?.[1] ?? "" };
        }),
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("The email did not arrive.");
}

/**
 * Just after the stack starts, the sign-in service can miss our email template. It then
 * sends its own text, without our link, and loads the template about 10 seconds later.
 */
export async function waitForEmailTemplate() {
  for (let attempt = 0; attempt < 30; attempt++) {
    const email = newEmail();
    const response = await fetch(`${process.env.SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: {
        apikey: process.env.SUPABASE_PUBLISHABLE_KEY!,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email,
        password: randomUUID(),
        data: { display_name: "Template check", language: "en" },
      }),
    });
    if (response.ok && (await mails(email))[0].Subject.includes("Trust Trade")) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("The sign-in service did not load supabase/templates/confirmation.html.");
}

export const admin = connect();

export async function cleanUp() {
  await admin`delete from auth.users where email like ${`${RUN}-%`}`;
  await admin`delete from internal.auth_attempt`;
}
