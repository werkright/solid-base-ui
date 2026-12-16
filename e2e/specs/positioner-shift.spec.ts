import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const rect = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  });

const center = async (page: Page, selector: string) => {
  const r = await rect(page, selector);
  return (r.left + r.right) / 2;
};

test.describe("Positioner collision handling", () => {
  test("shifts a popup inside collisionPadding and keeps the arrow on the anchor", async ({
    fixture,
  }) => {
    const page = await fixture("positioner-shift");
    await page.locator("#edge").click();
    const width = await page.evaluate(
      () => document.documentElement.clientWidth,
    );
    await expect
      .poll(async () => (await rect(page, "#edge-positioner")).right)
      .toBeCloseTo(width - 20, 0);
    await expect
      .poll(async () => (await center(page, "#edge-arrow")) - 0)
      .toBeCloseTo(await center(page, "#edge"), 0);
    await expect(page.locator("#edge-arrow")).not.toHaveAttribute(
      "data-uncentered",
    );
    const origin = await page
      .locator("#edge-positioner")
      .evaluate((el) =>
        parseFloat(el.style.getPropertyValue("--transform-origin")),
      );
    const left = (await rect(page, "#edge-positioner")).left;
    expect(origin + left).toBeCloseTo(await center(page, "#edge"), 0);
    await page.keyboard.press("Escape");

    await page.locator("#menu-edge").click();
    await expect
      .poll(async () => (await rect(page, "#menu-positioner")).left)
      .toBeCloseTo(12, 0);
  });

  test("stays inside collisionBoundary", async ({ fixture }) => {
    const page = await fixture("positioner-shift");
    await page.locator("#bounded").click();
    const boundary = await rect(page, "#boundary");
    await expect
      .poll(async () => (await rect(page, "#bounded-positioner")).right)
      .toBeCloseTo(boundary.right, 0);
    expect((await rect(page, "#bounded-positioner")).left).toBeGreaterThan(
      boundary.left,
    );
  });

  test("sticky keeps the popup in view after its anchor scrolls away, otherwise it leaves with the anchor", async ({
    fixture,
  }) => {
    const page = await fixture("positioner-shift");
    await page.locator("#sticky").click();
    await expect
      .poll(async () => (await rect(page, "#sticky-positioner")).top)
      .toBeGreaterThanOrEqual((await rect(page, "#sticky")).bottom - 1);
    await page.evaluate(() => scrollTo(0, 700));
    await expect
      .poll(async () => (await rect(page, "#sticky")).bottom)
      .toBeLessThan(0);
    // The default collisionPadding of 5 from the viewport top.
    await expect
      .poll(async () => (await rect(page, "#sticky-positioner")).top)
      .toBeCloseTo(5, 0);
    await page.keyboard.press("Escape");
    await page.evaluate(() => scrollTo(0, 0));

    await page.locator("#loose").click();
    await expect
      .poll(async () => (await rect(page, "#loose-positioner")).top)
      .toBeGreaterThanOrEqual((await rect(page, "#loose")).bottom - 1);
    await page.evaluate(() => scrollTo(0, 700));
    await expect
      .poll(async () => (await rect(page, "#loose-positioner")).bottom)
      .toBeLessThan(0);
  });
});
