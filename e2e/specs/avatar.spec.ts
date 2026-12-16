import { expect, test } from "./fixture";

test.describe("Avatar", () => {
  test("server renders the fallback, a loaded image replaces it", async ({
    fixture,
    request,
  }) => {
    const html = await (await request.get("/avatar")).text();
    expect(html).toContain('id="loaded-fallback"');
    expect(html).not.toContain('id="loaded-image"');
    const page = await fixture("avatar");
    const root = page.locator("#loaded");
    await expect(root).toHaveJSProperty("tagName", "SPAN");
    await expect(page.locator("#loaded-image")).toBeVisible();
    await expect(page.locator("#loaded-image")).toHaveAttribute("alt", "Pixel");
    await expect(page.locator("#loaded-fallback")).toHaveCount(0);
    await expect(page.locator("#log")).toHaveText("loading,loaded");
  });

  test("a broken image shows the delayed fallback, a new src loads", async ({
    fixture,
  }) => {
    const page = await fixture("avatar");
    await expect(page.locator("#broken-image")).toHaveCount(0);
    await expect(page.locator("#broken-fallback")).toHaveText("BR");
    await page.locator("#fix").click();
    await expect(page.locator("#broken-image")).toBeVisible();
    await expect(page.locator("#broken-fallback")).toHaveCount(0);
  });

  test("keepMounted renders the image with its status attributes", async ({
    fixture,
  }) => {
    const page = await fixture("avatar");
    const image = page.locator("#kept-image");
    await expect(image).toBeAttached();
    await expect(image).toHaveAttribute("data-error", "");
    await expect(image).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("#kept-fallback")).toHaveText("KM");
  });
});
