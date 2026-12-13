import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import en from "@/i18n/dictionaries/en.json";
import { MessagesProvider } from "@/i18n/messages-provider";

let pathname = "/ar/groups";
let query = "page=2";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(query),
}));

function renderSwitcher(current: "ar" | "en") {
  render(
    <MessagesProvider
      messages={{
        nav: { languageSwitcherLabel: en.nav.languageSwitcherLabel },
        languages: en.languages,
        states: { error: en.states.error },
      }}
    >
      <LanguageSwitcher current={current} />
    </MessagesProvider>,
  );
  return screen.getByRole("link");
}

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    pathname = "/ar/groups";
    query = "page=2";
  });

  test("links to the same path and query in the other language", () => {
    expect(renderSwitcher("ar").getAttribute("href")).toBe("/en/groups?page=2");
  });

  test("replaces only the leading prefix", () => {
    pathname = "/en";
    query = "";
    expect(renderSwitcher("en").getAttribute("href")).toBe("/ar");
  });

  test("names the target language in its own script", () => {
    const link = renderSwitcher("ar");
    expect(link.textContent).toBe("English");
    expect(link.getAttribute("lang")).toBe("en");
    expect(link.getAttribute("hreflang")).toBe("en");
  });

  test("writes the cookie only on activation", () => {
    const write = vi.spyOn(document, "cookie", "set");
    const link = renderSwitcher("ar");
    expect(write).not.toHaveBeenCalled();
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(write).toHaveBeenCalledWith("tt-lang=en; Path=/; SameSite=Lax; Max-Age=31536000");
    write.mockRestore();
  });
});
