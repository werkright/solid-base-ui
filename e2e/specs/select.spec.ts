import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

const center = (box: { y: number; height: number } | null) =>
  box ? box.y + box.height / 2 : Number.NaN;

const option = (page: Page, popup: string, name: string) =>
  page.locator(popup).getByRole("option", { name, exact: true });

test.describe("Select", () => {
  test("renders ARIA, placeholder and label on the server", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const trigger = page.locator("#basic");
    await expect(trigger).toHaveAttribute("role", "combobox");
    await expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveAttribute("data-placeholder", "");
    await expect(page.locator("#basic-value")).toHaveText("Select a fruit");
    await expect(page.locator("#basic-icon")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const labelId = await page.locator(".label").getAttribute("id");
    expect(labelId).toBeTruthy();
    await expect(trigger).toHaveAttribute("aria-labelledby", labelId ?? "");
    await page.locator(".label").click();
    await expect(trigger).toBeFocused();
  });

  test("mouse: opens aligned over the trigger, item press selects and closes", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const trigger = page.locator("#basic");
    await trigger.click();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(true);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("data-popup-open", "");
    await expect(trigger).toHaveAttribute("aria-controls", "basic-list");
    await expect(page.locator("#basic-list")).toHaveAttribute(
      "role",
      "listbox",
    );
    await expect(page.locator("#basic-popup")).toHaveAttribute(
      "data-side",
      "none",
    );
    await expect(page.locator("#basic-popup")).toHaveAttribute("data-open", "");
    const first = option(page, "#basic-popup", "Select a fruit");
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute("data-highlighted", "");
    const text = await first.locator("div").boundingBox();
    const value = await page.locator("#basic-value").boundingBox();
    // WebKit rounds text metrics differently and lands about 1.5px off, still visually aligned.
    expect(Math.abs(center(text) - center(value))).toBeLessThan(2);
    // Let the press that opened the popup age past the release guard.
    await page.waitForTimeout(450);
    await option(page, "#basic-popup", "Grapes").click();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(page.locator("#basic-value")).toHaveText("Grapes");
    await expect(trigger).not.toHaveAttribute("data-placeholder");
    await expect(trigger).toBeFocused();
    await trigger.click();
    const grapes = option(page, "#basic-popup", "Grapes");
    await expect(grapes).toBeFocused();
    await expect(grapes).toHaveAttribute("aria-selected", "true");
    await expect(grapes).toHaveAttribute("data-selected", "");
    await expect(grapes.locator(".indicator")).toHaveCount(1);
    const box = await grapes.locator("div").boundingBox();
    const valueBox = await page.locator("#basic-value").boundingBox();
    expect(center(box) - center(valueBox)).toBeCloseTo(0, 0);
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(trigger).toBeFocused();
  });

  test("a quick press and release on the trigger keeps it open without selecting", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const box = await page.locator("#basic").boundingBox();
    if (!box) throw new Error("no trigger box");
    await page.mouse.move(box.x + 20, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(true);
    await expect(page.locator("#basic-value")).toHaveText("Select a fruit");
  });

  test("press, drag and release selects the item under the pointer", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const box = await page.locator("#basic").boundingBox();
    if (!box) throw new Error("no trigger box");
    await page.mouse.move(box.x + 20, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(true);
    const target = await option(page, "#basic-popup", "Apple").boundingBox();
    if (!target) throw new Error("no option box");
    await page.mouse.move(box.x + 20, target.y + target.height / 2, {
      steps: 8,
    });
    await page.mouse.up();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(page.locator("#basic-value")).toHaveText("Apple");
  });

  test("keyboard: arrows, Home, End, typeahead, Enter selects, disabled is skipped by typeahead", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const trigger = page.locator("#basic");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    await expect(option(page, "#basic-popup", "Select a fruit")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(option(page, "#basic-popup", "Apple")).toBeFocused();
    await page.keyboard.press("End");
    await expect(option(page, "#basic-popup", "Pineapple")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(option(page, "#basic-popup", "Select a fruit")).toBeFocused();
    await page.keyboard.press("g");
    await expect(option(page, "#basic-popup", "Grapes")).toBeFocused();
    await expect(option(page, "#basic-popup", "Blueberry")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await page.keyboard.press("Enter");
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(page.locator("#basic-value")).toHaveText("Grapes");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(option(page, "#basic-popup", "Grapes")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(option(page, "#basic-popup", "Blueberry")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(600);
    await page.keyboard.press(" ");
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(page.locator("#basic-value")).toHaveText("Banana");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(page.locator("#multi")).toBeFocused();
  });

  test("closed trigger typeahead selects without opening and skips disabled items", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    await page.locator("#basic").focus();
    await page.keyboard.press("p");
    await expect(page.locator("#basic-value")).toHaveText("Pineapple");
    await page.waitForTimeout(600);
    await page.keyboard.press("b");
    await expect(page.locator("#basic-value")).toHaveText("Banana");
    await page.waitForTimeout(600);
    await page.keyboard.press("b");
    await expect(page.locator("#basic-value")).toHaveText("Banana");
    expect(await isOpen(page, "#basic-popup")).toBe(false);
  });

  test("outside press closes", async ({ fixture }) => {
    const page = await fixture("select");
    await page.locator("#basic").click();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(true);
    await page.mouse.click(700, 600);
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
  });

  test("controlled value, change reason and cancel by not updating", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const trigger = page.locator("#controlled");
    await expect(trigger).toHaveText("Banana");
    await trigger.click();
    await expect(page.locator("#controlled-popup")).toHaveAttribute(
      "data-side",
      "bottom",
    );
    await expect(option(page, "#controlled-popup", "Banana")).toBeFocused();
    await option(page, "#controlled-popup", "Apple").click();
    await expect(page.locator("#controlled-state")).toHaveText(
      "apple:item-press",
    );
    await expect(trigger).toHaveText("Apple");
    await trigger.click();
    await option(page, "#controlled-popup", "Pineapple").click();
    await expect(trigger).toHaveText("Apple");
    await expect(option(page, "#controlled-popup", "Apple")).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("multiple: toggles values, stays open, submits every value", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const trigger = page.locator("#multi");
    await expect(page.locator("#multi-value")).toHaveText("Red");
    await trigger.click();
    await expect(page.locator("#multi-popup")).toHaveAttribute(
      "aria-multiselectable",
      "true",
    );
    await option(page, "#multi-popup", "Blue").click();
    expect(await isOpen(page, "#multi-popup")).toBe(true);
    await expect(page.locator("#multi-value")).toHaveText("Red, Blue");
    await option(page, "#multi-popup", "Red").click();
    await expect(page.locator("#multi-value")).toHaveText("Blue");
    await option(page, "#multi-popup", "Green").click();
    await page.keyboard.press("Escape");
    await page.locator("#basic").focus();
    await page.keyboard.press("a");
    await page.evaluate(() => {
      const select = document.querySelector("#required");
      if (select instanceof HTMLElement) select.removeAttribute("id");
    });
    await page.locator("form").evaluate((form) => {
      if (form instanceof HTMLFormElement)
        for (const input of form.querySelectorAll("input[name=required]"))
          input.removeAttribute("required");
    });
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText(
      "fruit=apple&tags=blue&tags=green&required=",
    );
  });

  test("required inside a Field blocks submit and focuses the trigger", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const trigger = page.locator("#required");
    await expect(trigger).toHaveAttribute("aria-required", "true");
    await expect(trigger).toHaveAttribute(
      "aria-labelledby",
      (await page.locator("#required-label").getAttribute("id")) ?? "",
    );
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText("");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(option(page, "#required-popup", "Apple")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveText("Apple");
    await expect(trigger).toHaveAttribute("data-filled", "");
    await expect(trigger).toHaveAttribute("data-dirty", "");
  });

  test("readOnly opens but does not commit, disabled does not open", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    const readonly = page.locator("#readonly");
    await expect(readonly).toHaveAttribute("aria-readonly", "true");
    await expect(readonly).toHaveAttribute("data-readonly", "");
    await readonly.click();
    await expect.poll(() => isOpen(page, "#readonly-popup")).toBe(true);
    await page.waitForTimeout(450);
    await option(page, "#readonly-popup", "Grapes").click();
    await expect(readonly).toHaveText("Apple");
    await page.keyboard.press("Escape");
    await readonly.focus();
    await page.keyboard.press("g");
    await expect(readonly).toHaveText("Apple");
    const disabled = page.locator("#disabled");
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveAttribute("data-disabled", "");
    await disabled.click({ force: true });
    expect(await isOpen(page, "#disabled-popup")).toBe(false);
  });
});
