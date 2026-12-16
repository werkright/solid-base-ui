import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const isOpen = (page: Page) =>
  page.locator("#positioner").evaluate((el) => el.matches(":popover-open"));

test.describe("NavigationMenu", () => {
  test("renders nav, list and items with Base UI attributes", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await expect(page.locator("#root")).toHaveJSProperty("tagName", "NAV");
    await expect(page.locator("#list")).toHaveJSProperty("tagName", "UL");
    const trigger = page.locator("#trigger-1");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#icon-1")).toHaveText("▼");
    await expect(page.locator("#icon-1")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.locator("#content-1")).toHaveCount(0);
  });

  test("hover opens, switching triggers keeps it open and sets the direction, leaving closes", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").hover();
    await expect.poll(() => isOpen(page)).toBe(true);
    await expect(page.locator("#log")).toHaveText("one:trigger-hover");
    await expect(page.locator("#trigger-1")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(page.locator("#trigger-1")).toHaveAttribute(
      "data-popup-open",
      "",
    );
    await expect(page.locator("#trigger-1")).toHaveAttribute(
      "aria-controls",
      (await page.locator("#popup").getAttribute("id")) ?? "",
    );
    await expect(page.locator("#icon-1")).toHaveAttribute(
      "data-popup-open",
      "",
    );
    await expect(page.locator("#root")).toHaveAttribute("data-open", "");
    await expect(page.locator("#content-1")).toHaveAttribute("data-open", "");
    await expect(page.locator("#popup")).toHaveAttribute("data-side", "bottom");
    const first = await page.locator("#popup").boundingBox();
    const t1 = await page.locator("#trigger-1").boundingBox();
    expect(Math.abs(first!.x - t1!.x)).toBeLessThan(1.5);
    await page.locator("#trigger-2").hover();
    await expect(page.locator("#log")).toHaveText("two:trigger-hover");
    await expect(page.locator("#content-2")).toHaveAttribute(
      "data-activation-direction",
      "right",
    );
    await expect(page.locator("#trigger-1")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(page.locator("#content-1")).toHaveCount(0);
    await expect
      .poll(async () =>
        Math.round((await page.locator("#popup").boundingBox())!.x),
      )
      .toBe(Math.round((await page.locator("#trigger-2").boundingBox())!.x));
    await page.mouse.move(700, 500);
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("null:trigger-hover");
    await expect(page.locator("#trigger-2")).not.toBeFocused();
  });

  test("the pointer can travel from the trigger into the popup", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").hover();
    await expect.poll(() => isOpen(page)).toBe(true);
    const link = page.getByRole("link", { name: "Link 1" });
    await link.hover();
    await page.waitForTimeout(200);
    expect(await isOpen(page)).toBe(true);
  });

  test("click opens and stays open when the pointer leaves, Escape returns focus", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").click();
    await page.mouse.move(700, 500);
    await page.waitForTimeout(200);
    expect(await isOpen(page)).toBe(true);
    await page.getByRole("link", { name: "Link 1" }).focus();
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("null:escape-key");
    await expect(page.locator("#trigger-1")).toBeFocused();
  });

  test("keyboard: ArrowDown opens without moving focus, Tab walks through the popup in trigger order", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => isOpen(page)).toBe(true);
    await expect(page.locator("#log")).toHaveText("one:list-navigation");
    await expect(page.locator("#trigger-1")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Link 1" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Link 2" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#trigger-2")).toBeFocused();
    expect(await isOpen(page)).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("link", { name: "Link 2" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#trigger-1")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#close-external")).toBeFocused();
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("null:focus-out");
  });

  test("arrow keys move between top level items without looping", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#trigger-2")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#top-link")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#top-link")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(page.locator("#trigger-1")).toBeFocused();
    expect(await isOpen(page)).toBe(false);
  });

  test("click toggles, another trigger switches, outside press closes", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").click();
    await expect.poll(() => isOpen(page)).toBe(true);
    await page.locator("#trigger-2").click();
    await expect(page.locator("#trigger-2")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(await isOpen(page)).toBe(true);
    await page.mouse.click(700, 500);
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("null:outside-press");
  });

  test("links: active sets aria-current, closeOnClick closes", async ({
    fixture,
  }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-2").click();
    await expect(page.getByRole("link", { name: "Link 4" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("link", { name: "Link 4" })).toHaveAttribute(
      "data-active",
      "",
    );
    await page.locator("#trigger-1").click();
    await page.getByRole("link", { name: "Link 2" }).click();
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#log")).toHaveText("null:link-press");
  });

  test("controlled value closes from outside", async ({ fixture }) => {
    const page = await fixture("navigation-menu");
    await page.locator("#trigger-1").click();
    await expect.poll(() => isOpen(page)).toBe(true);
    await page.locator("#close-external").dispatchEvent("click");
    await expect.poll(() => isOpen(page)).toBe(false);
    await expect(page.locator("#trigger-1")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
