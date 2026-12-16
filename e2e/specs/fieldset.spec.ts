import { expect, test } from "./fixture";

test.describe("Fieldset", () => {
  test("legend labels the fieldset, disabled reaches fields", async ({
    fixture,
  }) => {
    const page = await fixture("fieldset");
    const fieldset = page.locator("#billing");
    await expect(fieldset).toHaveAttribute("aria-labelledby", "legend");
    await expect(fieldset).not.toHaveAttribute("data-disabled", "");
    await page.locator("#toggle").click();
    await expect(fieldset).toHaveAttribute("data-disabled", "");
    await expect(page.locator("#legend")).toHaveAttribute("data-disabled", "");
    await expect(page.locator("#street")).toBeDisabled();
    await expect(page.locator("#street-field")).toHaveAttribute(
      "data-disabled",
      "",
    );
    await page.locator("#toggle").click();
    await expect(page.locator("#street")).toBeEnabled();
  });
});
