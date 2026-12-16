import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page) =>
  page.locator("#positioner").evaluate((el) => el.matches(":popover-open"));

const center = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};

test.describe("NavigationMenu nested and sizing", () => {
  test("an inline nested menu switches its viewport on hover and keeps it when the pointer moves on", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu-nested");
    await page.locator("#product").hover();
    await expect.poll(() => isOpen(page)).toBe(true);
    await expect(page.locator("#inner-root")).toHaveJSProperty(
      "tagName",
      "DIV",
    );
    await expect(page.locator("#inner-root")).toHaveAttribute(
      "data-nested",
      "",
    );
    await expect(page.locator("#inner-developers")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(
      page.locator("#inner-viewport #inner-developers-content"),
    ).toBeVisible();
    await page.locator("#inner-designers").hover();
    await expect(page.locator("#nested-value")).toHaveText("designers");
    await expect(
      page.locator("#inner-viewport #inner-designers-content"),
    ).toBeVisible();
    // Out of the trigger, away from the viewport, still inside the parent popup.
    const popup = (await page.locator("#popup").boundingBox())!;
    await page.mouse.move(popup.x + 4, popup.y + popup.height - 3, {
      steps: 4,
    });
    await page.waitForTimeout(300);
    expect(await isOpen(page)).toBe(true);
    await expect(page.locator("#nested-value")).toHaveText("designers");
    await expect(page.locator("#inner-designers")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  test("arrow keys move through a nested list", async ({ fixture }) => {
    const page = await fixture("navigation-menu-nested");
    await page.locator("#product").focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => isOpen(page)).toBe(true);
    await page.locator("#inner-developers").focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#inner-designers")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#inner-developers")).toBeFocused();
  });

  test("the list ignores the pointer while it travels from a trigger to the open popup", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu-nested");
    await page.locator("#product").hover();
    await expect.poll(() => isOpen(page)).toBe(true);
    // Entering a trigger while the menu is open blocks its siblings.
    await page.locator("#learn").hover();
    await expect(page.locator("#learn")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(page.locator("#list")).toHaveCSS("pointer-events", "none");
    await expect(page.locator("#product")).toHaveCSS("pointer-events", "none");
    await expect(page.locator("#learn")).toHaveCSS("pointer-events", "auto");
    const popup = await center(page, "#popup");
    await page.mouse.move(popup.x, popup.y, { steps: 12 });
    await expect(page.locator("#list")).toHaveCSS("pointer-events", "auto");
    expect(await isOpen(page)).toBe(true);
    await expect(page.locator("#learn")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  test("content that grows while open resizes the popup, a window resize snaps it", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu-nested");
    await page.locator("#learn").click();
    await expect.poll(() => isOpen(page)).toBe(true);
    await page.waitForTimeout(300);
    const before = (await page.locator("#popup").boundingBox())!.height;
    const sizes: string[] = [];
    await page.exposeFunction("record", (value: string) => sizes.push(value));
    await page.locator("#popup").evaluate((popup) => {
      new MutationObserver(() =>
        Reflect.get(
          window,
          "record",
        )(popup.style.getPropertyValue("--popup-height")),
      ).observe(popup, { attributes: true, attributeFilter: ["style"] });
    });
    await page.locator("#grow").click();
    await expect
      .poll(async () => (await page.locator("#popup").boundingBox())!.height)
      .toBeGreaterThan(before + 90);
    await expect
      .poll(() =>
        page
          .locator("#popup")
          .evaluate((el) => el.style.getPropertyValue("--popup-height")),
      )
      .toBe("auto");
    expect(sizes).toContain(`${Math.round(before)}px`);
    await page.setViewportSize({ width: 1000, height: 700 });
    await expect(page.locator("#positioner")).toHaveAttribute(
      "data-instant",
      "",
    );
    expect(await isOpen(page)).toBe(true);
  });
});
