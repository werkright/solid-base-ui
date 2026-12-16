import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

test.describe("Popover", () => {
  test("click opens a labelled dialog, focuses the first field, Escape returns focus", async ({
    fixture,
  }) => {
    const page = await fixture("popover");
    const trigger = page.locator("#trigger");
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await expect(page.locator("#log")).toHaveText("true:trigger-press");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("data-popup-open", "");
    await expect(trigger).toHaveAttribute("data-pressed", "");
    const popup = page.locator("#popup");
    await expect(popup).toHaveAttribute("role", "dialog");
    await expect(popup).toHaveAttribute("aria-labelledby", "title");
    await expect(popup).toHaveAttribute("aria-describedby", /.+/);
    await expect(popup).toHaveAttribute("data-open", "");
    await expect(popup).toHaveAttribute("data-side", "bottom");
    await expect(trigger).toHaveAttribute(
      "aria-controls",
      (await popup.getAttribute("id")) ?? "",
    );
    await expect(page.locator("#width")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:escape-key");
    await expect(trigger).toBeFocused();
    await expect(popup).toHaveAttribute("data-closed", "");
  });

  test("trigger toggles, Close closes, outside press closes without moving focus back", async ({
    fixture,
  }) => {
    const page = await fixture("popover");
    const trigger = page.locator("#trigger");
    await trigger.click();
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await trigger.click();
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:trigger-press");
    await trigger.click();
    await page.locator("#close").click();
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:close-press");
    await trigger.click();
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await page.mouse.click(5, 600);
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:outside-press");
    await expect(trigger).not.toBeFocused();
  });

  test("keyboard: Enter opens with data-instant=click, focus leaving the popup closes it", async ({
    fixture,
  }) => {
    const page = await fixture("popover");
    await page.locator("#trigger").focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => isOpen(page, "#popup")).toBe(true);
    await expect(page.locator("#popup")).toHaveAttribute(
      "data-instant",
      "click",
    );
    await expect(page.locator("#width")).toBeFocused();
    await page.locator("#after").focus();
    await expect.poll(() => isOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:focus-out");
    await expect(page.locator("#after")).toBeFocused();
  });

  test("modal traps focus inside the popup while a Close part is rendered", async ({
    fixture,
  }) => {
    const page = await fixture("popover");
    await page.locator("#modal-trigger").click();
    await expect.poll(() => isOpen(page, "#modal")).toBe(true);
    await expect(page.locator("#modal-first")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#modal-close")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#modal-first")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#modal-close")).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("hidden");
    await page.locator("#modal-close").click();
    await expect.poll(() => isOpen(page, "#modal")).toBe(false);
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("");
  });

  test("openOnHover opens after the delay without moving focus and closes on leave", async ({
    fixture,
  }) => {
    const page = await fixture("popover");
    await page.locator("#hover-trigger").hover();
    await expect.poll(() => isOpen(page, "#hover")).toBe(true);
    await expect(page.locator("#hover-trigger")).not.toBeFocused();
    await page.mouse.move(5, 600);
    await expect.poll(() => isOpen(page, "#hover")).toBe(false);
  });

  test("controlled open follows the prop, a canceled change keeps it closed", async ({
    fixture,
  }) => {
    const page = await fixture("popover");
    await page.locator("#external").click();
    await expect.poll(() => isOpen(page, "#controlled")).toBe(true);
    await expect(page.locator("#controlled")).toHaveAttribute(
      "data-side",
      "right",
    );
    await expect(page.locator("#external")).toHaveText("External open");
    await page.locator("#controlled-trigger").click();
    await expect.poll(() => isOpen(page, "#controlled")).toBe(false);
    await expect(page.locator("#external")).toHaveText("External closed");
    await page.locator("#canceled-trigger").click();
    await page.waitForTimeout(150);
    expect(await isOpen(page, "#canceled")).toBe(false);
    await expect(page.locator("#canceled-trigger")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
