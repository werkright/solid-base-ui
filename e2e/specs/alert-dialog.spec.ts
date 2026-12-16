import type { Page } from "@playwright/test";
import { expect, test as base } from "./fixture";

/** The fixture waits for the load event, after the module script hydrated the page. */
const test = base.extend<{ hydrated: (name: string) => Promise<Page> }>({
  hydrated: async ({ fixture }, use) => {
    await use((name) => fixture(name));
  },
});

const dialogOpen = (page: Page) =>
  page.evaluate(
    () => document.querySelector("#popup")?.closest("dialog")?.open ?? false,
  );

test.describe("AlertDialog", () => {
  test("is a modal alertdialog that ignores backdrop presses", async ({
    hydrated,
  }) => {
    const page = await hydrated("alert-dialog");
    const trigger = page.locator("#trigger");
    await trigger.click();
    await expect.poll(() => dialogOpen(page)).toBe(true);
    const popup = page.locator("#popup");
    await expect(popup).toHaveAttribute("role", "alertdialog");
    await expect(popup).toHaveAttribute("aria-modal", "true");
    await expect(popup).toHaveAttribute("aria-describedby", /.+/);
    await expect(page.locator("#cancel")).toBeFocused();
    await page.mouse.click(5, 5);
    await page.waitForTimeout(300);
    expect(await dialogOpen(page)).toBe(true);
    await expect(page.locator("#reason")).toHaveText("trigger-press");
  });

  test("Escape and Close dismiss it and focus returns to the trigger", async ({
    hydrated,
  }) => {
    const page = await hydrated("alert-dialog");
    const trigger = page.locator("#trigger");
    await trigger.click();
    await expect.poll(() => dialogOpen(page)).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page)).toBe(false);
    await expect(page.locator("#reason")).toHaveText("escape-key");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(() => dialogOpen(page)).toBe(true);
    await page.locator("#confirm").click();
    await expect.poll(() => dialogOpen(page)).toBe(false);
    await expect(page.locator("#reason")).toHaveText("close-press");
    await expect(trigger).toBeFocused();
  });
});
