import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const shown = (page: Page, selector: string) =>
  page.evaluate(
    (target) =>
      document
        .querySelector(target)
        ?.closest("[popover]")
        ?.matches(":popover-open") ?? false,
    selector,
  );

/** Clicks without a pointer press, so no open popup takes it as an outside press. */
const activate = (page: Page, selector: string) =>
  page.evaluate((target) => {
    const element = document.querySelector(target);
    if (element instanceof HTMLElement) element.click();
  }, selector);

test.describe("Teardown while in use", () => {
  test("a filtering menu unmounts cleanly, closed or open", async ({
    fixture,
  }) => {
    const page = await fixture("teardown");
    await page.locator("#a-trigger").click();
    await expect(page.locator("#a-input")).toBeFocused();
    await page.keyboard.type("sa");
    await page.keyboard.press("Escape");
    await expect.poll(() => shown(page, "#a-input")).toBe(false);
    await activate(page, "#swap");
    await expect(page.locator("#b-trigger")).toBeVisible();
    await page.locator("#b-trigger").click();
    await expect(page.locator("#b-input")).toBeFocused();
    await activate(page, "#swap");
    await expect(page.locator("#a-trigger")).toBeVisible();
    await expect(page.locator("#b-input")).toHaveCount(0);
  });

  test("a tooltip disabled while open closes", async ({ fixture }) => {
    const page = await fixture("teardown");
    await page.locator("#tip-trigger").focus();
    await expect.poll(() => shown(page, "#tip")).toBe(true);
    await page.keyboard.press("d");
    await expect.poll(() => shown(page, "#tip")).toBe(false);
    await page.keyboard.press("d");
    await expect.poll(() => shown(page, "#tip")).toBe(false);
  });

  test("a nested AlertDialog closes its parent Dialog", async ({ fixture }) => {
    const page = await fixture("teardown");
    await page.locator("#edit-trigger").click();
    await expect(page.locator("#edit-popup")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#confirm-popup")).toBeVisible();
    await page.locator("#discard").click();
    await expect(page.locator("#confirm-popup")).toHaveCount(0);
    await expect(page.locator("#edit-popup")).toHaveCount(0);
  });
});
