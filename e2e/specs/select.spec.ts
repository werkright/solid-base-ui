import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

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

test.describe("Select extras", () => {
  test("items mount on the first trigger focus and stay mounted", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    await expect(page.locator("#basic-popup")).toHaveCount(0);
    await page.locator("#basic").focus();
    await expect(page.locator("#basic-popup")).toHaveCount(1);
    expect(await isOpen(page, "#basic-popup")).toBe(false);
  });

  test("modal: an outside press closes without reaching the element under it", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    await page.locator("#basic").click();
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(true);
    await expect(page.locator("[data-base-ui-inert]")).toHaveCount(1);
    await page.locator("#outside").click({ force: true });
    await expect.poll(() => isOpen(page, "#basic-popup")).toBe(false);
    await expect(page.locator("#outside-clicks")).toHaveText("0");
    await expect(page.locator("[data-base-ui-inert]")).toHaveCount(0);
    await page.locator("#outside").click();
    await expect(page.locator("#outside-clicks")).toHaveText("1");
  });

  test("aligned popup grows while the list scrolls, arrows transition", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    await page.locator("#long").scrollIntoViewIfNeeded();
    await page.locator("#long").click();
    await expect.poll(() => isOpen(page, "#long-popup")).toBe(true);
    await expect(page.locator("#long-popup")).toHaveAttribute(
      "data-side",
      "none",
    );
    const positioner = page.locator("#long-popup").locator("..");
    await expect
      .poll(
        async () =>
          (await page.locator("#long-up").count()) > 0 ||
          (await page.locator("#long-down").count()) > 0,
      )
      .toBe(true);
    const before = await positioner.boundingBox();
    await page.locator("#long-list").evaluate((list) => {
      list.scrollTop += 40;
    });
    await expect
      .poll(async () => (await positioner.boundingBox())?.height ?? 0)
      .toBeGreaterThan((before?.height ?? 0) + 20);
    expect((await positioner.boundingBox())?.y ?? 0).toBeLessThan(
      before?.y ?? 0,
    );
    await page.locator("#long-list").evaluate((list) => {
      list.scrollTop = list.scrollHeight;
    });
    await expect(page.locator("#long-down")).toHaveAttribute(
      "data-ending-style",
      "",
    );
    await expect(page.locator("#long-down")).toHaveCount(0);
  });

  test("touch opening hides the scroll arrows", async ({ fixture }) => {
    const page = await fixture("select");
    await page.locator("#long").evaluate((trigger) => {
      trigger.dispatchEvent(
        new PointerEvent("pointerdown", {
          pointerType: "touch",
          bubbles: true,
        }),
      );
      trigger.dispatchEvent(
        new MouseEvent("click", { detail: 1, bubbles: true }),
      );
    });
    await expect.poll(() => isOpen(page, "#long-popup")).toBe(true);
    await expect(page.locator("#long-popup")).not.toHaveAttribute(
      "data-side",
      "none",
    );
    await page.waitForTimeout(300);
    await expect(page.locator("#long-up")).toHaveCount(0);
    await expect(page.locator("#long-down")).toHaveCount(0);
  });

  test("reasons cancel-open and window-resize", async ({ fixture }) => {
    const page = await fixture("select");
    await page.locator("#long").scrollIntoViewIfNeeded();
    const box = await page.locator("#long").boundingBox();
    if (!box) throw new Error("no trigger box");
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.down();
    await expect.poll(() => isOpen(page, "#long-popup")).toBe(true);
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await expect(page.locator("#reasons")).toHaveText(
      "true:trigger-press,false:cancel-open",
    );
    await page.locator("#long").click();
    await expect.poll(() => isOpen(page, "#long-popup")).toBe(true);
    const size = page.viewportSize();
    await page.setViewportSize({
      width: (size?.width ?? 1280) - 40,
      height: size?.height ?? 720,
    });
    await expect(page.locator("#reasons")).toHaveText(/false:window-resize$/);
  });

  test("preventUnmountOnClose holds the popup until actionsRef unmount, finalFocus, indicator transitions", async ({
    fixture,
  }) => {
    const page = await fixture("select");
    await page.locator("#held").click();
    await expect.poll(() => isOpen(page, "#held-popup")).toBe(true);
    await expect(page.locator("#held-indicator-b")).not.toHaveAttribute(
      "data-selected",
    );
    await expect(option(page, "#held-popup", "a")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#held-indicator-a")).toHaveAttribute(
      "data-ending-style",
      "",
    );
    await expect(page.locator("#held-popup")).toHaveAttribute(
      "data-closed",
      "",
    );
    await page.waitForTimeout(400);
    expect(await isOpen(page, "#held-popup")).toBe(true);
    await expect(page.locator("#held-popup")).toHaveAttribute(
      "data-ending-style",
      "",
    );
    await page.locator("#unmount").click();
    await expect.poll(() => isOpen(page, "#held-popup")).toBe(false);
    await page.locator("#held").focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => isOpen(page, "#held-popup")).toBe(true);
    await expect(option(page, "#held-popup", "b")).toBeFocused();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      document.querySelector<HTMLButtonElement>("#unmount")?.click();
    });
    await expect(page.locator("#final-target")).toBeFocused();
  });
});
