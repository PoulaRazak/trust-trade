"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { StateMessage } from "@/components/ui/state-message";
import { DEFAULT_LOCALE, hasLocale } from "@/i18n/config";
import { useMessages } from "@/i18n/messages-provider";

// The thrown value is deliberately not read: no technical detail reaches the visitor.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { error } = useMessages().states;
  const { lang } = useParams<{ lang: string }>();

  return (
    <StateMessage
      variant="error"
      title={error.title}
      body={error.body}
      actions={
        <>
          <button
            type="button"
            onClick={() => retry()}
            className="rounded-sm border border-border px-4 py-2"
          >
            {error.retry}
          </button>
          <Link
            href={`/${hasLocale(lang) ? lang : DEFAULT_LOCALE}`}
            className="rounded-sm px-4 py-2 underline underline-offset-4"
          >
            {error.home}
          </Link>
        </>
      }
    />
  );
}
