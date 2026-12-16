import { expect, test } from "./fixture";

type Page = import("@playwright/test").Page;

const isOpen = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

const highlighted = (page: Page, input: string) =>
  page.locator(input).evaluate((el) => {
    const id = el.getAttribute("aria-activedescendant");
    return id ? (document.getElementById(id)?.textContent ?? null) : null;
  });

test.describe("Combobox", () => {
  test("renders on the server with combobox ARIA and the selected label", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#input");
    await expect(input).toHaveAttribute("role", "combobox");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await expect(input).toHaveAttribute("aria-haspopup", "listbox");
    await expect(input).toHaveAttribute("aria-autocomplete", "list");
    await expect(input).toHaveAttribute("aria-labelledby", /.+/);
    await expect(input).toHaveValue("Banana");
    await expect(page.locator("#trigger")).toHaveAttribute("tabindex", "-1");
    expect(await isOpen(page, "#single-popup")).toBe(false);
  });

  test("opens on input press, highlights the selection, arrows navigate virtually", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#input");
    await input.click();
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(true);
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await expect(input).toHaveAttribute(
      "aria-controls",
      (await page.locator("#single-list").getAttribute("id")) ?? "",
    );
    await expect(input).toHaveAttribute("data-popup-open", "");
    await expect(page.locator("#single-popup")).toHaveAttribute(
      "data-open",
      "",
    );
    await expect(page.locator("#single-popup")).toHaveAttribute(
      "data-side",
      "bottom",
    );
    await expect.poll(() => highlighted(page, "#input")).toBe("Banana✓");
    const banana = page.getByRole("option", { name: "Banana" });
    await expect(banana).toHaveAttribute("aria-selected", "true");
    await expect(banana).toHaveAttribute("data-selected", "");
    await expect(banana).toHaveAttribute("data-highlighted", "");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#input")).toBe("Cherry");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#input")).toBe("Grape");
    await expect(page.getByRole("option", { name: "Grape" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#input")).toBe(null);
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#input")).toBe("Apple");
    await expect(input).toBeFocused();
  });

  test("typing filters, Enter selects, Escape closes then clears", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#input");
    await input.click();
    await input.fill("");
    await input.pressSequentially("le");
    await expect(page.locator("#single-list [role=option]")).toHaveText([
      "Apple",
      "Lemon",
    ]);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(page.locator("#value")).toHaveText("Lemon");
    await expect(page.locator("#reason")).toHaveText("item-press");
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(false);
    await expect(input).toHaveValue("Lemon");
    await input.press("ArrowDown");
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(true);
    await expect(page.locator("#single-list [role=option]")).toHaveCount(5);
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(false);
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#value")).toHaveText("null");
    await expect(input).toHaveValue("");
    await input.pressSequentially("zz");
    await expect(page.locator("#single-popup")).toHaveAttribute(
      "data-empty",
      "",
    );
    await expect(page.locator("#single-empty")).toHaveText("No fruit");
  });

  test("item press selects, outside press closes, clear and trigger work", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    await page.locator("#trigger").click();
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(true);
    await expect(page.locator("#input")).toBeFocused();
    await page.getByRole("option", { name: "Cherry" }).click();
    await expect(page.locator("#value")).toHaveText("Cherry");
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(false);
    await page.locator("#input").click();
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(true);
    await page.locator("#outside").click();
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(false);
    await page.locator("#clear").click();
    await expect(page.locator("#value")).toHaveText("null");
    await expect(page.locator("#reason")).toHaveText("clear-press");
    await expect(page.locator("#clear")).toHaveCount(0);
  });

  test("multiple: chips, toggling, keyboard chip navigation and form values", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#tags-input");
    await expect(page.locator("#chips")).toHaveAttribute("role", "toolbar");
    await input.click();
    await expect.poll(() => isOpen(page, "#multi-popup")).toBe(true);
    await expect(page.locator("#multi-list")).toHaveAttribute(
      "aria-multiselectable",
      "true",
    );
    await page.getByRole("option", { name: "Cherry" }).click();
    await expect(page.locator("#tags")).toHaveText("Apple,Cherry");
    expect(await isOpen(page, "#multi-popup")).toBe(true);
    await page.getByRole("option", { name: "Apple" }).click();
    await expect(page.locator("#tags")).toHaveText("Cherry");
    await page.keyboard.press("Escape");
    await input.press("ArrowLeft");
    await expect(page.locator(".chip").last()).toBeFocused();
    await page.keyboard.press("Backspace");
    await expect(page.locator("#tags")).toHaveText("");
    await expect(input).toBeFocused();
    await input.click();
    await page.getByRole("option", { name: "Lemon" }).click();
    await page.getByRole("option", { name: "Apple" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Remove Lemon" }).click();
    await expect(page.locator("#tags")).toHaveText("Apple");
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText(
      JSON.stringify([
        ["fruit", "Banana"],
        ["tags", "Apple"],
      ]),
    );
  });
});
