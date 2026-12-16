import { expect, test } from "./fixture";

test.describe("Radio", () => {
  test("indicator, data attributes, read only", async ({ fixture }) => {
    const page = await fixture("radio");
    const red = page.locator("[role=radio]").nth(0);
    const blue = page.locator("[role=radio]").nth(1);
    const green = page.locator("[role=radio]").nth(2);
    await expect(red).toHaveAttribute("aria-checked", "true");
    await expect(red).toHaveAttribute("data-checked", "");
    await expect(blue).toHaveAttribute("data-unchecked", "");
    await expect(page.locator("#red-indicator")).toHaveAttribute(
      "data-checked",
      "",
    );
    await expect(page.locator("#blue-indicator")).toHaveCount(0);
    await page.getByText("Blue").click();
    await expect(blue).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("#blue-indicator")).toHaveCount(1);
    await expect(page.locator("#red-indicator")).toHaveCount(0);
    expect(await page.locator("input#blue").isChecked()).toBe(true);
    await expect(green).toHaveAttribute("data-readonly", "");
    await green.click();
    await expect(green).toHaveAttribute("aria-checked", "false");
    await expect(blue).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Enter");
    await expect(blue).toHaveAttribute("aria-checked", "true");
  });
});
