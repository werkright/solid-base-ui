import { expect, test } from "./fixture";

test.describe("Switch", () => {
  test("toggles by click, label and Space, submits uncheckedValue", async ({
    fixture,
  }) => {
    const page = await fixture("switch");
    const root = page.locator("[role=switch]").first();
    const thumb = page.locator("#thumb");
    await expect(root).toHaveAttribute("aria-checked", "false");
    await expect(thumb).toHaveAttribute("data-unchecked", "");
    await page.locator("#submit").click();
    await expect(page.locator("#log")).toHaveText("wifi=off");
    await root.click();
    await expect(root).toHaveAttribute("aria-checked", "true");
    await expect(root).toHaveAttribute("data-checked", "");
    await expect(thumb).toHaveAttribute("data-checked", "");
    await expect(root).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#log")).toHaveText("wifi=on");
    await expect(root).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Space");
    await expect(root).toHaveAttribute("aria-checked", "false");
    await page.locator("label[for=wifi]").click();
    await expect(root).toHaveAttribute("aria-checked", "true");
    const labelId = await page.locator("label[for=wifi]").getAttribute("id");
    await expect(root).toHaveAttribute("aria-labelledby", labelId ?? "missing");
  });

  test("controlled and disabled", async ({ fixture }) => {
    const page = await fixture("switch");
    const controlled = page.locator("[role=switch][aria-label=Controlled]");
    await expect(controlled).toHaveAttribute("aria-checked", "true");
    await controlled.click();
    await expect(page.locator("#controlled-state")).toHaveText("false");
    await expect(controlled).toHaveAttribute("aria-checked", "false");
    const disabled = page.locator("[role=switch][aria-label=Disabled]");
    await expect(disabled).toHaveAttribute("aria-disabled", "true");
    await expect(disabled).toHaveAttribute("data-disabled", "");
    await disabled.click({ force: true });
    await expect(disabled).toHaveAttribute("aria-checked", "false");
  });
});
