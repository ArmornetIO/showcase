import { page } from "vitest/browser";
import { describe, it, expect, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import SegmentGroup from "./SegmentGroup.svelte";

const OPTIONS = [
  { value: "off", label: "Off" },
  { value: "block", label: "Block", tone: "error" as const },
];

describe("SegmentGroup", () => {
  it("picks an option", async () => {
    const onchange = vi.fn();
    render(SegmentGroup, { options: OPTIONS, value: "off", onchange });
    await page.getByRole("button", { name: "Block" }).click();
    expect(onchange).toHaveBeenCalledWith("block");
  });

  it("colours the selected option by its tone", async () => {
    render(SegmentGroup, {
      options: OPTIONS,
      value: "block",
      onchange: () => {},
    });
    await expect
      .element(page.getByRole("button", { name: "Block" }))
      .toHaveClass(/text-\[var\(--palette-red\)\]/);
  });

  it("is shorter at size sm", async () => {
    render(SegmentGroup, {
      options: OPTIONS,
      value: "off",
      onchange: () => {},
      size: "sm",
    });
    await expect
      .element(page.getByRole("button", { name: "Off" }))
      .toHaveClass(/py-\[0\.2rem\]/);
  });
});
