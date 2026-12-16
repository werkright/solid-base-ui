import { expect, test } from "./fixture";

test.describe("ToggleGroup", () => {
  test("single selection, roving focus skips disabled toggles and loops", async ({
    fixture,
  }) => {
    const page = await fixture("toggle-group");
    const group = page.locator("#single");
    await expect(group).toHaveAttribute("role", "group");
    await expect(group).toHaveAttribute("data-orientation", "horizontal");
    await expect(group).not.toHaveAttribute("data-multiple");
    await expect(page.locator("#left")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#left")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("#right")).toHaveAttribute("tabindex", "-1");
    await page.locator("#right").click();
    await expect(page.locator("#value")).toHaveText("right");
    await expect(page.locator("#left")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(page.locator("#right")).toHaveAttribute("tabindex", "0");
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#left")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#right")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(page.locator("#left")).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.locator("#right")).toBeFocused();
    await page.keyboard.press(" ");
    await expect(page.locator("#value")).toHaveText("none");
  });

  test("multiple, vertical without loop, disabled group", async ({
    fixture,
  }) => {
    const page = await fixture("toggle-group");
    const group = page.locator("#multiple");
    await expect(group).toHaveAttribute("data-multiple", "");
    await expect(group).toHaveAttribute("data-orientation", "vertical");
    await expect(page.locator("#bold")).toHaveAttribute("data-pressed", "");
    await page.locator("#italic").click();
    await expect(page.locator("#multi")).toHaveText("bold,italic");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#underline")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#underline")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#underline")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#multi")).toHaveText("bold,italic,underline");
    await page.locator("#bold").click();
    await expect(page.locator("#multi")).toHaveText("italic,underline");
    await expect(page.locator("#group-disabled")).toHaveAttribute(
      "data-disabled",
      "",
    );
    await expect(page.locator("#x")).toBeDisabled();
  });
});
