import { expect, test } from "./fixture";

test.describe("Combobox and Autocomplete in popups", () => {
  test("an input inside the popup keeps what is typed and the popup opens at its trigger", async ({
    fixture,
  }) => {
    const page = await fixture("combobox-popup");
    const trigger = page.locator("#country-trigger");
    await trigger.click();
    const input = page.locator("#country-input");
    await expect(input).toBeFocused();
    const box = await trigger.boundingBox();
    const popup = await page.locator("#country-popup").boundingBox();
    expect(box && popup && popup.y >= box.y + box.height).toBe(true);
    expect(box && popup && Math.abs(popup.x - box.x) < 200).toBe(true);
    await page.keyboard.type("ger");
    await expect(input).toHaveValue("ger");
    await expect(page.locator("#country-list [role=option]")).toHaveText([
      "Algeria",
      "Germany",
      "Niger",
      "Nigeria",
    ]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#country")).toHaveText("Germany");
    await expect(trigger).toHaveText("Germany");
  });

  test("Enter on an item of a grouped collection selects it", async ({
    fixture,
  }) => {
    const page = await fixture("combobox-popup");
    await page.locator("#produce-input").click();
    await page.keyboard.type("e");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#picked")).toHaveText("Leek");
  });

  test("Escape in an inline Autocomplete closes the surrounding Dialog", async ({
    fixture,
  }) => {
    const page = await fixture("combobox-popup");
    await page.locator("#palette-trigger").click();
    const input = page.locator("#palette-input");
    await input.click();
    await page.keyboard.type("file");
    await expect(page.locator("#palette-list [role=option]")).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(page.locator("#palette-popup")).toHaveCount(0);
    await expect(page.locator("#palette-reason")).toHaveText("escape-key");
  });
});
