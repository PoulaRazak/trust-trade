"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** The answer to a form. Takes the focus after each answer, so it is read out. */
export function Notice({
  tone,
  title,
  answer,
  children,
}: {
  tone: "error" | "success";
  title: string;
  /** The form state it belongs to: a new one moves the focus again. */
  answer?: unknown;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), [answer]);

  return (
    <div
      ref={box}
      tabIndex={-1}
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-col gap-2 border-s-4 py-1 ps-4 ${tone === "error" ? "border-error" : "border-border"}`}
    >
      <h2 className={`font-semibold ${tone === "error" ? "text-error" : ""}`}>{title}</h2>
      {children}
    </div>
  );
}
