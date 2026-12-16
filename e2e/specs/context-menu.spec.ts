import { expect, test } from "./fixture";

const isOpen = (page: import("@playwright/test").Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

const corner = (page: import("@playwright/test").Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return [Math.round(rect.left), Math.round(rect.top)];
  });

// Subpixel layout can shift the popup by a fraction under load.
const expectNear = (actual: number[], expected: number[]) =>
  expected.forEach((value, i) =>
    expect(Math.abs((actual[i] ?? Number.NaN) - value)).toBeLessThan(1.5),
  );

test.describe("ContextMenu", () => {
  test("right click opens at the pointer, moves on a second right click, keyboard works", async ({
    fixture,
  }) => {
    const page = await fixture("context-menu");
    const area = page.locator("#area");
    const box = await area.boundingBox();
    if (!box) throw new Error("no trigger box");
    const x = Math.round(box.x + 40);
    const y = Math.round(box.y + 30);
    await page.mouse.click(x, y, { button: "right" });
    await expect.poll(() => isOpen(page, "#cm")).toBe(true);
    await expect(area).toHaveAttribute("data-popup-open", "");
    await expect(page.locator("#cm")).toHaveAttribute("data-side", "bottom");
    expectNear(await corner(page, "#cm"), [x + 2, y - 5]);
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Back" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#cm")).toBe(false);
    await page.mouse.click(x + 150, y + 100, { button: "right" });
    await expect.poll(() => isOpen(page, "#cm")).toBe(true);
    expectNear(await corner(page, "#cm"), [x + 152, y + 95]);
    await page.getByRole("menuitem", { name: "Reload" }).click();
    await expect(page.locator("#picked")).toHaveText("reload");
    await expect.poll(() => isOpen(page, "#cm")).toBe(false);
  });

  test("submenu opens and an outside press closes", async ({ fixture }) => {
    const page = await fixture("context-menu");
    const box = await page.locator("#area").boundingBox();
    if (!box) throw new Error("no trigger box");
    await page.mouse.click(box.x + 20, box.y + 20, { button: "right" });
    await expect.poll(() => isOpen(page, "#cm")).toBe(true);
    await page.locator("#cm-sub").hover();
    await expect.poll(() => isOpen(page, "#cm-submenu")).toBe(true);
    await page.mouse.click(700, 600);
    await expect.poll(() => isOpen(page, "#cm")).toBe(false);
  });
});
