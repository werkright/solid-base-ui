import { expect, test } from "./fixture";

test.describe("Checkbox", () => {
  test("toggles by click, label, Space; Enter submits; hidden input follows", async ({
    fixture,
  }) => {
    const page = await fixture("checkbox");
    const box = page.locator("#form [role=checkbox]").first();
    const input = page.locator("input#terms");
    await expect(box).toHaveAttribute("aria-checked", "false");
    await expect(box).toHaveAttribute("data-unchecked", "");
    await expect(box).toHaveAttribute("tabindex", "0");
    await expect(input).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("#terms-indicator")).toHaveCount(0);
    const labelId = await page.locator("label[for=terms]").getAttribute("id");
    await expect(box).toHaveAttribute("aria-labelledby", labelId ?? "missing");
    await box.click();
    await expect(box).toHaveAttribute("aria-checked", "true");
    await expect(box).toHaveAttribute("data-checked", "");
    await expect(box).toBeFocused();
    await expect(page.locator("#terms-indicator")).toHaveAttribute(
      "data-checked",
      "",
    );
    expect(await input.isChecked()).toBe(true);
    await page.keyboard.press("Space");
    await expect(box).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("#terms-indicator")).toHaveCount(0);
    await page.locator("label[for=terms]").click();
    await expect(box).toHaveAttribute("aria-checked", "true");
    await expect(box).toBeFocused();
    expect(await input.isChecked()).toBe(true);
    await page.keyboard.press("Enter");
    await expect(box).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("#log")).toHaveText("submitted terms=yes");
  });

  test("controlled, canceled, indeterminate", async ({ fixture }) => {
    const page = await fixture("checkbox");
    const controlled = page.locator("[role=checkbox][aria-label=Controlled]");
    await controlled.click();
    await expect(page.locator("#controlled-state")).toHaveText("true");
    await expect(controlled).toHaveAttribute("aria-checked", "true");
    await controlled.click();
    await expect(page.locator("#controlled-state")).toHaveText("false");
    const canceled = page.locator("[role=checkbox][aria-label=Canceled]");
    await canceled.click();
    await expect(canceled).toHaveAttribute("aria-checked", "false");
    expect(await page.locator("input#canceled").isChecked()).toBe(false);
    const mixed = page.locator("[role=checkbox][aria-label=Mixed]");
    await expect(mixed).toHaveAttribute("aria-checked", "mixed");
    await expect(mixed).toHaveAttribute("data-indeterminate", "");
    await expect(mixed).not.toHaveAttribute("data-unchecked", "");
    await expect(page.locator("#mixed-indicator")).toHaveAttribute(
      "data-indeterminate",
      "",
    );
    expect(
      await page
        .locator("input#mixed")
        .evaluate((el) => el instanceof HTMLInputElement && el.indeterminate),
    ).toBe(true);
  });

  test("disabled and read only", async ({ fixture }) => {
    const page = await fixture("checkbox");
    const disabled = page.locator("[role=checkbox][aria-label=Disabled]");
    await expect(disabled).toHaveAttribute("aria-disabled", "true");
    await expect(disabled).toHaveAttribute("data-disabled", "");
    await expect(disabled).toHaveAttribute("tabindex", "-1");
    await disabled.click({ force: true });
    await expect(disabled).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("#log")).toHaveText("");
    const readOnly = page.locator("[role=checkbox][aria-label='Read only']");
    await expect(readOnly).toHaveAttribute("aria-readonly", "true");
    await expect(readOnly).toHaveAttribute("data-readonly", "");
    await readOnly.click();
    await expect(readOnly).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Space");
    await expect(readOnly).toHaveAttribute("aria-checked", "true");
  });
});
