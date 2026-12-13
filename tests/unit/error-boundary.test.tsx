import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import ErrorPage from "@/app/[lang]/error";
import GlobalError from "@/app/global-error";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";
import { MessagesProvider } from "@/i18n/messages-provider";

vi.mock("next/navigation", () => ({ useParams: () => ({ lang: "en" }) }));
// next/font is compiled away by Next and has no runtime outside it.
vi.mock("@/app/fonts", () => ({ fontVariables: "" }));

const error = Object.assign(new Error("secret detail"), { digest: "abc123digest" });
const leaks = /secret detail|abc123digest|at .+\(.+\)/;

describe("error boundaries", () => {
  test("app/[lang]/error shows a translated message, retry and home", () => {
    const retry = vi.fn();
    render(
      <MessagesProvider
        messages={{
          nav: { languageSwitcherLabel: en.nav.languageSwitcherLabel },
          languages: en.languages,
          states: { error: en.states.error },
        }}
      >
        <ErrorPage error={error} retry={retry} />
      </MessagesProvider>,
    );
    expect(screen.getByRole("alert").textContent).toContain(en.states.error.title);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/en");
    fireEvent.click(screen.getByRole("button", { name: en.states.error.retry }));
    expect(retry).toHaveBeenCalledOnce();
    expect(document.body.textContent).not.toMatch(leaks);
  });

  test("global-error shows both languages, each with its own lang and dir", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    const { baseElement } = render(<GlobalError error={error} retry={retry} />);
    for (const [lang, dir, dictionary] of [
      ["ar", "rtl", ar],
      ["en", "ltr", en],
    ] as const) {
      const block = document.querySelector(`section[lang="${lang}"][dir="${dir}"]`)!;
      expect(block.textContent).toContain(dictionary.states.error.title);
    }
    fireEvent.click(screen.getByRole("button", { name: en.states.error.retry }));
    expect(retry).toHaveBeenCalledOnce();
    expect(baseElement.textContent).not.toMatch(leaks);
  });
});
