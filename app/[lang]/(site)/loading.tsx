import { StateMessage } from "@/components/ui/state-message";
import { getDictionary } from "@/i18n/dictionaries";

export default async function Loading() {
  const { states } = await getDictionary();
  return <StateMessage variant="loading" title={states.loading} />;
}
