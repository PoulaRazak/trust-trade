import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import Loading from "@/app/[lang]/(site)/loading";
import { StateMessage } from "@/components/ui/state-message";
import { loadDictionary } from "@/i18n/dictionaries";

let current: "ar" | "en" = "ar";
vi.mock("next/root-params", () => ({ lang: async () => current }));

// Written out, so a page that uses the wrong language's text fails.
describe.each([
  ["ar", "جارٍ التحميل…", "لا يوجد ما يُعرض بعد."],
  ["en", "Loading…", "Nothing to show yet."],
] as const)("%s", (lang, loading, empty) => {
  test("the loading page is translated", async () => {
    current = lang;
    render(await Loading());
    expect(screen.getByRole("status").textContent).toBe(loading);
  });

  test("the empty state is translated", async () => {
    const { states } = await loadDictionary(lang);
    render(<StateMessage variant="empty" title={states.empty} />);
    expect(screen.getByRole("status").textContent).toBe(empty);
  });
});
