import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { FormField } from "@/components/ui/form-field";

const value = "  مرحبا <b> world  ";

describe("FormField", () => {
  test("binds the label and describes the control with hint and error", () => {
    render(
      <FormField id="name" label="Name" hint="Hint" error="Error">
        <input defaultValue={value} />
      </FormField>,
    );
    const input = screen.getByLabelText<HTMLInputElement>("Name");
    expect(input.id).toBe("name");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const described = input.getAttribute("aria-describedby")!.split(" ");
    expect(described.map((id) => document.getElementById(id)?.textContent)).toEqual([
      "Hint",
      "Error",
    ]);
    expect(input.value).toBe(value);
  });

  test("is not marked invalid without an error", () => {
    render(
      <FormField id="name" label="Name">
        <input />
      </FormField>,
    );
    const input = screen.getByLabelText("Name");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(input.hasAttribute("aria-describedby")).toBe(false);
  });
});
