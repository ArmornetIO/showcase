import { page } from "vitest/browser";
import { describe, it, expect, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import StatStrip from "./StatStrip.svelte";

describe("StatStrip · band", () => {
  it("draws every reading, label and value", async () => {
    render(StatStrip, {
      density: "band",
      items: [
        { value: "4", label: "Seen, no rule", color: "danger" },
        { value: "0", label: "Blocks held", color: "warn" },
      ],
    });
    await expect.element(page.getByText("Seen, no rule")).toBeInTheDocument();
    await expect.element(page.getByText("Blocks held")).toBeInTheDocument();
  });

  it("makes only a reading with onclick a button, pressed when active", async () => {
    const onclick = vi.fn();
    render(StatStrip, {
      density: "band",
      items: [
        { value: "4", label: "Filters", onclick, active: true },
        { value: "0", label: "Display only" },
      ],
    });
    const buttons = page.getByRole("button");
    await expect.element(buttons).toHaveAttribute("aria-pressed", "true");
    expect(await buttons.all()).toHaveLength(1);
    await buttons.click();
    expect(onclick).toHaveBeenCalledOnce();
  });
});
