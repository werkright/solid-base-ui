import { expect, test } from "./fixture";

test.describe("Toolbar", () => {
  test("roles, data attributes and disabled handling", async ({ fixture }) => {
    const page = await fixture("toolbar");
    const root = page.locator("#toolbar");
    await expect(root).toHaveAttribute("role", "toolbar");
    await expect(root).toHaveAttribute("aria-orientation", "horizontal");
    await expect(root).toHaveAttribute("data-orientation", "horizontal");
    await expect(page.locator("#cut")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("#cut")).toHaveAttribute("data-focusable", "");
    const copy = page.locator("#copy");
    await expect(copy).not.toHaveAttribute("disabled");
    await expect(copy).toHaveAttribute("aria-disabled", "true");
    await expect(copy).toHaveAttribute("data-disabled", "");
    await expect(page.locator("#paste")).toBeDisabled();
    await expect(page.locator("#separator")).toHaveAttribute(
      "aria-orientation",
      "vertical",
    );
    await expect(page.locator("#group")).toHaveAttribute("role", "group");
    await expect(page.locator("#group")).toHaveAttribute("data-disabled", "");
    await expect(page.locator("#grouped")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await expect(page.locator("#link")).toHaveAttribute(
      "data-orientation",
      "horizontal",
    );
    await page.locator("#cut").click();
    await expect(page.locator("#log")).toHaveText("cut");
    await copy.click({ force: true });
    await expect(page.locator("#log")).toHaveText("cut");
  });

  test("arrow keys move through buttons, toggle group, input and link, no Home or End", async ({
    fixture,
  }) => {
    const page = await fixture("toolbar");
    await page.locator("#cut").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#copy")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#align-left")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#align-right")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#align-right")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#grouped")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#input")).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.locator("#input")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#input")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#link")).toBeFocused();
    await expect(page.locator("#link")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("#cut")).toHaveAttribute("tabindex", "-1");
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#cut")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#link")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#input")).toBeFocused();
  });

  test("vertical toolbar uses up and down without loop", async ({
    fixture,
  }) => {
    const page = await fixture("toolbar");
    await expect(page.locator("#v-separator")).toHaveAttribute(
      "aria-orientation",
      "horizontal",
    );
    await page.locator("#v1").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#v1")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#v2")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#v2")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#v1")).toBeFocused();
  });
});
