import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { UserText } from "@/components/ui/user-text";

test("isolates direction and leaves the text unchanged", () => {
  const text = "  مجموعة ABC 123 (test)!  <script>  ";
  const { container } = render(<UserText>{text}</UserText>);
  const bdi = container.firstElementChild!;
  expect(bdi.tagName).toBe("BDI");
  expect(bdi.getAttribute("dir")).toBe("auto");
  expect(bdi.textContent).toBe(text);
});
