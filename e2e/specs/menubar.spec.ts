import { expect, test } from "./fixture";

const isOpen = (page: import("@playwright/test").Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

test.describe("Menubar", () => {
  test("roles, roving tabindex and arrow keys between triggers", async ({
    fixture,
  }) => {
    const page = await fixture("menubar");
    const bar = page.locator("#bar");
    await expect(bar).toHaveAttribute("role", "menubar");
    await expect(bar).toHaveAttribute("aria-orientation", "horizontal");
    await expect(bar).toHaveAttribute("data-modal", "");
    await expect(page.locator("#mb-File")).toHaveAttribute("role", "menuitem");
    await expect(page.locator("#mb-File")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("#mb-Edit")).toHaveAttribute("tabindex", "-1");
    await page.locator("#mb-File").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#mb-Edit")).toBeFocused();
    await expect(page.locator("#mb-Edit")).toHaveAttribute("tabindex", "0");
    await page.keyboard.press("End");
    await expect(page.locator("#mb-View")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#mb-File")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(page.locator("#mb-File")).toBeFocused();
  });

  test("arrows inside an open menu move to the next menu, Escape returns focus", async ({
    fixture,
  }) => {
    const page = await fixture("menubar");
    await page.locator("#mb-File").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "New" })).toBeFocused();
    await expect(page.locator("#bar")).toHaveAttribute(
      "data-has-submenu-open",
      "",
    );
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("menuitem", { name: "Undo" })).toBeFocused();
    await expect.poll(() => isOpen(page, "#mb-File-menu")).toBe(false);
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("menuitem", { name: "New" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#mb-File-menu")).toBe(false);
    await expect(page.locator("#mb-File")).toBeFocused();
  });

  test("hover switches menus only while one is open", async ({ fixture }) => {
    const page = await fixture("menubar");
    await page.locator("#mb-Edit").hover();
    await page.waitForTimeout(200);
    expect(await isOpen(page, "#mb-Edit-menu")).toBe(false);
    await page.locator("#mb-File").click();
    await expect.poll(() => isOpen(page, "#mb-File-menu")).toBe(true);
    await page.locator("#mb-Edit").hover();
    await expect.poll(() => isOpen(page, "#mb-Edit-menu")).toBe(true);
    await expect.poll(() => isOpen(page, "#mb-File-menu")).toBe(false);
    await expect(page.locator("#mb-Edit")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.locator("#mb-View").click();
    await expect.poll(() => isOpen(page, "#mb-View-menu")).toBe(true);
    await page.locator("#mb-View").click();
    await expect.poll(() => isOpen(page, "#mb-View-menu")).toBe(false);
    await expect(page.locator("#bar")).not.toHaveAttribute(
      "data-has-submenu-open",
      "",
    );
  });
});
