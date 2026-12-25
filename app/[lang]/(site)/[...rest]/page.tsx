import { notFound } from "next/navigation";

// With two root layouts, an unmatched URL does not reach `[lang]/not-found.tsx` by itself.
export default function UnknownPage() {
  notFound();
}
