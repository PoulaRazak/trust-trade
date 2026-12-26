import Link from "next/link";

export function TextLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="self-start rounded-sm underline underline-offset-4">
      {label}
    </Link>
  );
}
