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

test.describe("Combobox extras", () => {
  test("the popup and its items unmount while closed", async ({ fixture }) => {
    const page = await fixture("combobox");
    await expect(page.locator("#single-popup")).toHaveCount(0);
    await page.locator("#input").click();
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator("#single-popup")).toHaveCount(0);
  });

  test("visually hidden dismiss buttons close the popup", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    await page.locator("#input").click();
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(true);
    const dismiss = page.locator('[role="button"][aria-label="Dismiss"]');
    await expect(dismiss).toHaveCount(2);
    await dismiss.first().evaluate((element) => {
      if (element instanceof HTMLElement) element.click();
    });
    await expect.poll(() => isOpen(page, "#single-popup")).toBe(false);
    await expect(dismiss).toHaveCount(0);
  });

  test("virtualized: index contract, ids by index, Enter on a scrolled in item", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#virtual-input");
    await input.click();
    await expect.poll(() => isOpen(page, "#virtual-popup")).toBe(true);
    for (let i = 0; i < 12; i += 1) await page.keyboard.press("ArrowDown");
    await expect(page.locator("#virtual-highlight")).toHaveText("Item 12@11");
    const id = await input.getAttribute("aria-activedescendant");
    expect(id).toMatch(/-11$/);
    await expect(page.locator(`[id="${id}"]`)).toHaveAttribute(
      "data-highlighted",
      "",
    );
    await expect(page.locator(`[id="${id}"]`)).toHaveText("Item 12");
    await page.keyboard.press("Enter");
    await expect(page.locator("#virtual-value")).toHaveText("Item 12");
    await input.click();
    await input.fill("");
    await input.pressSequentially("Item 99");
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#virtual-highlight")).toHaveText(/@10$/);
  });

  test("createItems: labels from the collection, primitive values", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#produce-input");
    await expect(input).toHaveValue("Blackberry");
    await input.click();
    await input.fill("");
    await input.pressSequentially("can");
    await expect(page.locator("#produce-popup [role=option]")).toHaveText([
      "Cantaloupe",
    ]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#produce-value")).toHaveText("c");
    await expect(input).toHaveValue("Cantaloupe");
  });

  test("Clear transitions out before it unmounts", async ({ fixture }) => {
    const page = await fixture("combobox");
    const clear = page.locator("#produce-clear");
    await expect(clear).toHaveAttribute("data-visible", "");
    await clear.click();
    await expect(page.locator("#produce-value")).toHaveText("null");
    await expect(clear).toHaveAttribute("data-ending-style", "");
    await expect(clear).toHaveCount(0);
  });

  test("input inside the popup: preventUnmountOnClose, actionsRef unmount, finalFocus", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const trigger = page.locator("#dialog-trigger");
    await expect(trigger).toHaveAttribute("role", "combobox");
    await expect(trigger).toHaveAttribute("tabindex", "0");
    await trigger.click();
    await expect.poll(() => isOpen(page, "#dialog-popup")).toBe(true);
    await expect(page.locator("#dialog-input")).toBeFocused();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    expect(await isOpen(page, "#dialog-popup")).toBe(true);
    await expect(page.locator("#dialog-popup")).toHaveAttribute(
      "data-ending-style",
      "",
    );
    await page.evaluate(() => {
      document.querySelector<HTMLButtonElement>("#dialog-unmount")?.click();
    });
    await expect.poll(() => isOpen(page, "#dialog-popup")).toBe(false);
    await expect(page.locator("#dialog-final")).toBeFocused();
    await expect(page.locator("#dialog-reasons")).toHaveText(
      "true:trigger-press,false:escape-key",
    );
  });

  test("grid: ArrowDown keeps the column, ArrowRight moves on, rows wrap", async ({
    fixture,
  }) => {
    const page = await fixture("combobox");
    const input = page.locator("#grid-input");
    await input.click();
    await expect.poll(() => isOpen(page, "#grid-popup")).toBe(true);
    await expect(page.locator("#grid-popup [role=grid]")).toHaveCount(1);
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("A1");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("A3");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("B3");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("C2");
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("A2");
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("C2");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe(null);
    await page.keyboard.press("ArrowUp");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("C2");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => highlighted(page, "#grid-input")).toBe("C1");
    await page.keyboard.press("Enter");
    await expect(page.locator("#grid-value")).toHaveText("C1");
  });
});
