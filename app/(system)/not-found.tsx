import { StateMessage } from "@/components/ui/state-message";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { loadDictionary } from "@/i18n/dictionaries";

export default async function NotFound() {
  const { states } = await loadDictionary(DEFAULT_LOCALE);

  return (
    <StateMessage
      variant="notFound"
      title={states.notFound.title}
      body={states.notFound.body}
      actions={
        // A full navigation: the target uses a different root layout.
        <a href={`/${DEFAULT_LOCALE}`} className="rounded-sm underline underline-offset-4">
          {states.notFound.home}
        </a>
      }
    />
  );
}
