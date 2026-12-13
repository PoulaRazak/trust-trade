import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { StateMessage } from "@/components/ui/state-message";

describe("StateMessage", () => {
  test.each([
    ["loading", "status"],
    ["empty", "status"],
    ["error", "alert"],
  ] as const)("%s uses role %s", (variant, role) => {
    render(<StateMessage variant={variant} title="T" />);
    expect(screen.getByRole(role).textContent).toContain("T");
  });

  test("not-found has a page heading, a body and actions", () => {
    render(<StateMessage variant="notFound" title="T" body="B" actions={<a href="#home">H</a>} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("T");
    expect(screen.getByText("B")).toBeTruthy();
    expect(screen.getByRole("link").getAttribute("href")).toBe("#home");
  });

  test("does not render unknown props such as an error object", () => {
    const extra = { error: new Error("secret detail") };
    const { container } = render(<StateMessage variant="error" title="T" {...extra} />);
    expect(container.textContent).toBe("T");
  });
});
