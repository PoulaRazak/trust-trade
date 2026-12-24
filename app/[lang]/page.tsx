import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export default async function HomePage() {
  if (!hasLocale(await lang())) notFound();
  const { site } = await getDictionary();

  return (
    <>
      <h1 className="text-4xl font-semibold">{site.name}</h1>
      <p className="max-w-prose text-lg">{site.description}</p>
      <p className="text-sm">{site.status}</p>
    </>
  );
}
