"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Dictionary } from "./dictionaries";

/** The only strings sent to the browser (contracts/translations.md). */
export type ClientMessages = {
  nav: Pick<Dictionary["nav"], "languageSwitcherLabel">;
  languages: Dictionary["languages"];
  states: Pick<Dictionary["states"], "error">;
};

const MessagesContext = createContext<ClientMessages | null>(null);

export function MessagesProvider({
  messages,
  children,
}: {
  messages: ClientMessages;
  children: ReactNode;
}) {
  return <MessagesContext value={messages}>{children}</MessagesContext>;
}

export function useMessages() {
  const messages = useContext(MessagesContext);
  if (!messages) throw new Error("useMessages must be used inside MessagesProvider");
  return messages;
}
