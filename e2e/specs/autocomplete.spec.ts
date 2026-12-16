import { expect, test } from "./fixture";

type Page = import("@playwright/test").Page;

// Closed popups unmount, so a missing popup counts as closed.
const isOpen = (page: Page, popup: string) =>
  page.evaluate(
    (selector) =>
      document
        .querySelector(selector)
        ?.closest("[popover]")
        ?.matches(":popover-open") ?? false,
    popup,
  );

test.describe("Autocomplete", () => {
  test("does not open on click, opens on typing and filters", async ({
    fixture,
  }) => {
    const page = await fixture("autocomplete");
    const input = page.locator("#input");
    await expect(input).toHaveAttribute("role", "combobox");
    await expect(input).toHaveAttribute("name", "search");
    await input.click();
    await page.waitForTimeout(150);
    expect(await isOpen(page, "#popup")).toBe(false);
    await input.pressSequentially("f");
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await expect(page.locator("#list [role=option]")).toHaveText([
      "feature",
      "fix",
      "refactor",
    ]);
    await expect(
      page.locator("#list [role=option]").first(),
    ).not.toHaveAttribute("aria-selected", /.*/);
    await expect(page.locator("#value")).toHaveText("f");
  });

  test("keyboard highlight reports onItemHighlighted, Enter fills the input", async ({
    fixture,
  }) => {
    const page = await fixture("autocomplete");
    const input = page.locator("#input");
    await input.pressSequentially("fi");
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#highlighted")).toHaveText("fix");
    await expect(input).toHaveValue("fi");
    await page.keyboard.press("Enter");
    await expect(input).toHaveValue("fix");
    await expect(page.locator("#value")).toHaveText("fix");
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
  });

  test("mode both completes inline while navigating and Escape closes", async ({
    fixture,
  }) => {
    const page = await fixture("autocomplete");
    const input = page.locator("#inline-input");
    await input.pressSequentially("d");
    await expect.poll(() => isOpen(page, "#inline-popup")).toBe(true);
    await expect(input).toHaveAttribute("aria-autocomplete", "both");
    await page.keyboard.press("ArrowDown");
    await expect(input).toHaveValue("docs");
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#inline-popup")).toBe(false);
    await page.locator("#outside").click();
  });

  test("empty state and outside press", async ({ fixture }) => {
    const page = await fixture("autocomplete");
    const input = page.locator("#input");
    await input.pressSequentially("qq");
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await expect(page.locator("#popup")).toHaveAttribute("data-empty", "");
    await expect(page.locator("#empty")).toHaveText("No tags");
    await page.locator("#outside").click();
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
  });
});
