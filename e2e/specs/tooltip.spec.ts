import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

test.describe("Tooltip", () => {
  test("hover opens after the delay above the trigger and closes on leave without moving focus", async ({
    fixture,
  }) => {
    const page = await fixture("tooltip");
    const trigger = page.locator("#one-trigger");
    await trigger.hover();
    await page.waitForTimeout(100);
    expect(await isOpen(page, "#one")).toBe(false);
    await expect.poll(() => isOpen(page, "#one")).toBe(true);
    await expect(page.locator("#log")).toHaveText("true:trigger-hover");
    await expect(trigger).toHaveAttribute("data-popup-open", "");
    await expect(page.locator("#one")).toHaveAttribute("data-open", "");
    await expect(page.locator("#one")).toHaveAttribute("data-side", "top");
    await expect(page.locator("#one")).not.toHaveAttribute("role", /.*/);
    await expect(page.locator("#one-arrow")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const tip = (await page.locator("#one").boundingBox())!;
    const box = (await trigger.boundingBox())!;
    expect(tip.y + tip.height).toBeLessThanOrEqual(box.y);
    await page.mouse.move(600, 600);
    await expect.poll(() => isOpen(page, "#one")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:trigger-hover");
    await expect(trigger).not.toBeFocused();
  });

  test("Provider opens the next tooltip at once and closes the previous one", async ({
    fixture,
  }) => {
    const page = await fixture("tooltip");
    await page.locator("#one-trigger").hover();
    await expect.poll(() => isOpen(page, "#one")).toBe(true);
    await page.locator("#two-trigger").hover();
    await expect.poll(() => isOpen(page, "#two")).toBe(true);
    await expect(page.locator("#two")).toHaveAttribute("data-instant", "delay");
    await expect.poll(() => isOpen(page, "#one")).toBe(false);
  });

  test("keyboard focus opens with data-instant=focus, Escape and blur close, focus stays", async ({
    fixture,
  }) => {
    const page = await fixture("tooltip");
    await page.locator("#log").click();
    await page.keyboard.press("Tab");
    await expect(page.locator("#one-trigger")).toBeFocused();
    await expect.poll(() => isOpen(page, "#one")).toBe(true);
    await expect(page.locator("#one")).toHaveAttribute("data-instant", "focus");
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#one")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:escape-key");
    await expect(page.locator("#one-trigger")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect.poll(() => isOpen(page, "#two")).toBe(true);
    await page.keyboard.press("Tab");
    await expect.poll(() => isOpen(page, "#two")).toBe(false);
  });

  test("pressing the trigger closes the tooltip", async ({ fixture }) => {
    const page = await fixture("tooltip");
    await page.locator("#one-trigger").hover();
    await expect.poll(() => isOpen(page, "#one")).toBe(true);
    await page.mouse.down();
    await expect.poll(() => isOpen(page, "#one")).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:trigger-press");
    await page.mouse.up();
  });

  test("controlled open follows the prop", async ({ fixture }) => {
    const page = await fixture("tooltip");
    await page.locator("#toggle").dispatchEvent("click");
    await expect.poll(() => isOpen(page, "#three")).toBe(true);
    await page.locator("#toggle").dispatchEvent("click");
    await expect.poll(() => isOpen(page, "#three")).toBe(false);
  });

  test("a tooltip inside an open popover never closes the popover", async ({
    fixture,
  }) => {
    const page = await fixture("tooltip");
    await page.locator("#popover-trigger").click();
    await expect.poll(() => isOpen(page, "#popover")).toBe(true);
    await page.locator("#inner-trigger").hover();
    await expect.poll(() => isOpen(page, "#inner")).toBe(true);
    await page.mouse.move(600, 600);
    await expect.poll(() => isOpen(page, "#inner")).toBe(false);
    expect(await isOpen(page, "#popover")).toBe(true);
  });
});
