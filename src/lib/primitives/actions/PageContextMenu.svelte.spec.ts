import { page } from "vitest/browser";
import { describe, it, expect, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import PageContextMenu from "./PageContextMenu.svelte";
import { liveHooks } from "../../agent/hooks.svelte.js";

describe("PageContextMenu", () => {
  it("renders the primary action", async () => {
    render(PageContextMenu, { primary: { label: "New", onclick: () => {} } });
    await expect.element(page.getByText("New")).toBeInTheDocument();
  });

  it("fires the primary onclick", async () => {
    const onclick = vi.fn();
    render(PageContextMenu, { primary: { label: "New", onclick } });
    await page.getByText("New").click();
    expect(onclick).toHaveBeenCalledOnce();
  });

  it("renders secondary actions", async () => {
    render(PageContextMenu, {
      secondary: [{ label: "Mesh", onclick: () => {} }],
    });
    await expect.element(page.getByText("Mesh")).toBeInTheDocument();
  });

  it("shows the Filter trigger when search or filterGroups are provided", async () => {
    render(PageContextMenu, { search: { value: "", set: () => {} } });
    await expect.element(page.getByText("Filter")).toBeInTheDocument();
  });

  it("shows the Display trigger when sort is provided", async () => {
    render(PageContextMenu, {
      sort: {
        options: [{ v: "a", l: "A" }],
        key: "a",
        dir: "asc",
        set: () => {},
      },
    });
    await expect.element(page.getByText("Display")).toBeInTheDocument();
  });

  it("renders active filter chips", async () => {
    render(PageContextMenu, {
      chips: [{ label: "Status: Open", remove: () => {} }],
    });
    await expect.element(page.getByText("Status: Open")).toBeInTheDocument();
  });

  it("folds chips into a count on the Filter trigger when there is a filter menu", async () => {
    render(PageContextMenu, {
      chips: [{ label: "Status: Open", remove: () => {} }],
      filterGroups: [
        { title: "Status", options: [{ v: "open", l: "Open" }], current: "open", set: () => {} },
      ],
    });
    await expect.element(page.getByLabelText("1 active")).toBeInTheDocument();
    await expect.element(page.getByText("Status: Open")).not.toBeInTheDocument();
  });

  describe("page hooks", () => {
    const hook = (id: string) => liveHooks().find((h) => h.id === id);

    it("lets the agent press a primary that opens something, and only point at one that doesn't", async () => {
      const onclick = vi.fn();
      render(PageContextMenu, {
        primary: { label: "New", opens: true, onclick },
        secondary: [{ label: "Sync", onclick: () => {} }],
      });
      expect(await hook("button:new")?.apply?.({ move: "click" })).toEqual({ ok: true });
      expect(onclick).toHaveBeenCalledOnce();
      expect(hook("button:sync")?.opens).toBe(false);
    });

    it("works the search, facets and sort as view changes, and drops the panels' empty select hooks", async () => {
      const setText = vi.fn();
      const setGroup = vi.fn();
      const setSort = vi.fn();
      render(PageContextMenu, {
        search: { value: "", set: setText },
        filterGroups: [{ title: "Status", options: [{ v: "open", l: "Open" }], current: "all", set: setGroup }],
        sort: { options: [{ v: "name", l: "Name" }, { v: "age", l: "Age" }], key: "name", dir: "asc", set: setSort },
      });
      await hook("search:search")?.apply?.({ move: "filter", params: { text: "acme" } });
      await hook("choice:status")?.apply?.({ move: "select", params: { value: "open" } });
      await hook("choice:sort-by")?.apply?.({ move: "select", params: { value: "age" } });
      await hook("choice:sort-direction")?.apply?.({ move: "select", params: { value: "desc" } });
      expect(setText).toHaveBeenCalledWith("acme");
      expect(setGroup).toHaveBeenCalledWith("open");
      expect(setSort).toHaveBeenCalledWith("age", "asc");
      expect(setSort).toHaveBeenCalledWith("name", "desc");
      expect(liveHooks().some((h) => h.id.startsWith("select:"))).toBe(false);
    });

    it("exposes each ⋯ row as a button anchored on the trigger", async () => {
      const onclick = vi.fn();
      render(PageContextMenu, { menu: [{ label: "Import", opens: true, onclick }] });
      const row = hook("button:import");
      expect(row?.element?.()).toBe(hook("button:more-actions")?.element?.());
      await row?.apply?.({ move: "click" });
      expect(onclick).toHaveBeenCalledOnce();
    });
  });
});
