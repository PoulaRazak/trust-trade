import type { ReactNode } from "react";

const ROLES = {
  loading: "status",
  empty: "status",
  error: "alert",
  notFound: undefined,
} as const;

export function StateMessage({
  variant,
  title,
  body,
  actions,
}: {
  variant: keyof typeof ROLES;
  title: string;
  body?: string;
  actions?: ReactNode;
}) {
  // Error and not-found states stand for a whole page, so their title is the page heading.
  const Title = variant === "error" || variant === "notFound" ? "h1" : "p";

  return (
    <div role={ROLES[variant]} className="flex flex-col items-center gap-4 text-center">
      <Title className="text-2xl font-semibold">{title}</Title>
      {body ? <p>{body}</p> : null}
      {actions ? <div className="flex flex-wrap justify-center gap-4">{actions}</div> : null}
    </div>
  );
}
