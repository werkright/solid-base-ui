import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

const backdrop = (page: Page) => page.locator("[data-base-ui-inert]");

const outsidePoint = async (page: Page) => {
  const box = (await page.locator("#outside").boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.describe("Menu modality", () => {
  test("a modal menu blocks outside presses and page scroll", async ({
    fixture,
  }) => {
    const page = await fixture("menu-modal");
    await page.locator("#modal-trigger").click();
    await expect.poll(() => isOpen(page, "#modal-menu")).toBe(true);
    await expect(backdrop(page)).toHaveCount(1);
    const point = await outsidePoint(page);
    await page.mouse.move(point.x, point.y);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.mouse.click(point.x, point.y);
    await expect.poll(() => isOpen(page, "#modal-menu")).toBe(false);
    await expect(page.locator("#clicks")).toHaveText("0");
    await expect(backdrop(page)).toHaveCount(0);
    // The trigger is cut out of the backdrop, so it still toggles the menu.
    await page.locator("#modal-trigger").click();
    await expect.poll(() => isOpen(page, "#modal-menu")).toBe(true);
    await page.locator("#modal-trigger").click();
    await expect.poll(() => isOpen(page, "#modal-menu")).toBe(false);
  });

  test("modal={false} lets outside presses and scroll through", async ({
    fixture,
  }) => {
    const page = await fixture("menu-modal");
    await page.locator("#free-trigger").click();
    await expect.poll(() => isOpen(page, "#free-menu")).toBe(true);
    await expect(backdrop(page)).toHaveCount(0);
    const point = await outsidePoint(page);
    await page.mouse.move(point.x, point.y);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.mouse.click(point.x, point.y);
    await expect.poll(() => isOpen(page, "#free-menu")).toBe(false);
    await expect(page.locator("#clicks")).toHaveText("1");
  });

  test("a menu opened on hover is never modal", async ({ fixture }) => {
    const page = await fixture("menu-modal");
    await page.locator("#hover-trigger").hover();
    await expect.poll(() => isOpen(page, "#hover-menu")).toBe(true);
    await expect(backdrop(page)).toHaveCount(0);
  });

  test("a context menu blocks the whole page without a cutout", async ({
    fixture,
  }) => {
    const page = await fixture("menu-modal");
    await page.locator("#area").click({ button: "right" });
    await expect.poll(() => isOpen(page, "#context-menu")).toBe(true);
    await expect(backdrop(page)).toHaveCount(1);
    expect(
      await backdrop(page).evaluate((el) => getComputedStyle(el).clipPath),
    ).toBe("none");
    const point = await outsidePoint(page);
    await page.mouse.click(point.x, point.y);
    await expect.poll(() => isOpen(page, "#context-menu")).toBe(false);
    await expect(page.locator("#clicks")).toHaveText("0");
  });
});
