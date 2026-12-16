import { expect, test } from "./fixture";

const isOpen = (page: import("@playwright/test").Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

test.describe("Menu", () => {
  test("opens by click, closes by Escape and returns focus", async ({
    fixture,
  }) => {
    const page = await fixture("menu");
    const trigger = page.locator("#trigger");
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect.poll(() => isOpen(page, "#menu")).toBe(true);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("data-popup-open", "");
    await expect(page.locator("#menu")).toHaveAttribute("data-open", "");
    await expect(page.locator("#menu")).toHaveAttribute("data-side", "bottom");
    const handle = await trigger.elementHandle();
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#menu")).toBe(false);
    await expect(trigger).toBeFocused();
    expect(
      await handle?.evaluate((el) => el.isConnected),
      "trigger element kept",
    ).toBe(true);
  });

  test("keyboard: open on first item, arrows skip disabled, Home, End, typeahead, Tab closes", async ({
    fixture,
  }) => {
    const page = await fixture("menu");
    await page.locator("#trigger").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Profile" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Billing" })).toBeFocused();
    await expect(
      page.getByRole("menuitem", { name: "Billing" }),
    ).toHaveAttribute("data-highlighted", "");
    await page.keyboard.press("ArrowDown");
    await expect(
      page.getByRole("menuitem", { name: "Settings" }),
    ).toBeFocused();
    await page.keyboard.press("Home");
    await expect(page.getByRole("menuitem", { name: "Profile" })).toBeFocused();
    await page.keyboard.press("s");
    await expect(
      page.getByRole("menuitem", { name: "Settings" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect.poll(() => isOpen(page, "#menu")).toBe(false);
  });

  test("ArrowDown on the trigger opens, item press closes and runs onClick", async ({
    fixture,
  }) => {
    const page = await fixture("menu");
    await page.locator("#trigger").focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Profile" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#picked")).toHaveText("billing");
    await expect.poll(() => isOpen(page, "#menu")).toBe(false);
  });

  test("outside press closes", async ({ fixture }) => {
    const page = await fixture("menu");
    await page.locator("#trigger").click();
    await expect.poll(() => isOpen(page, "#menu")).toBe(true);
    await page.mouse.click(600, 600);
    await expect.poll(() => isOpen(page, "#menu")).toBe(false);
  });

  test("checkbox and radio items stay open and update", async ({ fixture }) => {
    const page = await fixture("menu");
    await page.locator("#trigger").click();
    const bold = page.locator("#bold");
    await expect(bold).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("#bold-indicator")).toHaveCount(0);
    await bold.click();
    await expect(bold).toHaveAttribute("aria-checked", "true");
    await expect(bold).toHaveAttribute("data-checked", "");
    await expect(page.locator("#bold-indicator")).toBeVisible();
    await page.locator("#right").click();
    await expect(page.locator("#right")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(page.locator("#left")).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(await isOpen(page, "#menu")).toBe(true);
  });

  test("submenu: hover opens without stealing focus, ArrowRight enters, ArrowLeft leaves", async ({
    fixture,
  }) => {
    const page = await fixture("menu");
    await page.locator("#trigger").click();
    const subTrigger = page.locator("#sub-trigger");
    await subTrigger.hover();
    await expect.poll(() => isOpen(page, "#submenu")).toBe(true);
    await expect(subTrigger).toBeFocused();
    await expect(page.locator("#submenu")).toHaveAttribute(
      "data-side",
      "inline-end",
    );
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => isOpen(page, "#submenu")).toBe(false);
    await expect(subTrigger).toBeFocused();
    expect(await isOpen(page, "#menu")).toBe(true);
  });
});
