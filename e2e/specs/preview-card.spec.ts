import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page) =>
  page
    .locator("#card")
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

test.describe("PreviewCard", () => {
  test("hover opens after the delay, the card is hoverable, leaving closes after the close delay", async ({
    fixture,
  }) => {
    const page = await fixture("preview-card");
    const trigger = page.locator("#trigger");
    await expect(trigger).toHaveJSProperty("tagName", "A");
    await trigger.hover();
    await expect.poll(() => isOpen(page)).toBe(true);
    await expect(page.locator("#log")).toHaveText("true:trigger-hover");
    await expect(trigger).toHaveAttribute("data-popup-open", "");
    await expect(page.locator("#card")).toHaveAttribute("data-open", "");
    await expect(page.locator("#card")).toHaveAttribute("data-side", "bottom");
    await page.getByRole("link", { name: "More" }).hover();
    await page.waitForTimeout(400);
    expect(await isOpen(page)).toBe(true);
    await page.mouse.move(900, 600);
    await page.waitForTimeout(80);
    expect(await isOpen(page)).toBe(true);
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:trigger-hover");
    await expect(trigger).not.toBeFocused();
  });

  test("keyboard focus opens after the delay, Escape closes", async ({
    fixture,
  }) => {
    const page = await fixture("preview-card");
    await page.locator("#before").focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("#trigger")).toBeFocused();
    await expect.poll(() => isOpen(page)).toBe(true);
    await expect(page.locator("#log")).toHaveText("true:trigger-focus");
    await expect(page.locator("#card")).toHaveAttribute(
      "data-instant",
      "focus",
    );
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("false:escape-key");
  });

  test("outside press closes", async ({ fixture }) => {
    const page = await fixture("preview-card");
    await page.locator("#trigger").hover();
    await expect.poll(() => isOpen(page)).toBe(true);
    await page.mouse.click(900, 600);
    await expect.poll(() => isOpen(page)).toBe(false);
  });
});
