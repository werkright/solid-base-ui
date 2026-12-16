import { expect, test } from "./fixture";

test.describe("DirectionProvider, CSPProvider, useMediaQuery", () => {
  test("useDirection follows the nearest provider", async ({ fixture }) => {
    const page = await fixture("direction-provider");
    await expect(page.locator("#outside")).toHaveText("ltr");
    await expect(page.locator("#inside")).toHaveText("rtl");
    await page.locator("#toggle").click();
    await expect(page.locator("#inside")).toHaveText("ltr");
  });

  test("useMediaQuery follows the viewport", async ({ fixture }) => {
    const page = await fixture("direction-provider");
    await page.setViewportSize({ width: 1000, height: 600 });
    await expect(page.locator("#wide")).toHaveText("true");
    await page.setViewportSize({ width: 600, height: 600 });
    await expect(page.locator("#wide")).toHaveText("false");
    await page.setViewportSize({ width: 900, height: 600 });
    await expect(page.locator("#wide")).toHaveText("true");
  });
});
