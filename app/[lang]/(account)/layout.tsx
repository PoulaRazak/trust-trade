import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/[lang]">) {
  return <div className="flex w-full max-w-md flex-col gap-6 text-start">{children}</div>;
}
