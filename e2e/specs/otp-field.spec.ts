import { expect, test } from "./fixture";

test.describe("OTPField", () => {
  test("renders ARIA, ids and the hidden input", async ({ fixture }) => {
    const page = await fixture("otp-field");
    const root = page.locator(".code");
    const slots = page.locator(".slot");
    await expect(root).toHaveAttribute("role", "group");
    await expect(slots.nth(0)).toHaveAttribute("id", "code");
    await expect(slots.nth(1)).toHaveAttribute("id", "code-2");
    await expect(slots.nth(0)).toHaveAttribute("autocomplete", "one-time-code");
    await expect(slots.nth(1)).toHaveAttribute("autocomplete", "off");
    await expect(slots.nth(0)).toHaveAttribute("inputmode", "numeric");
    await expect(slots.nth(0)).toHaveAttribute("maxlength", "4");
    await expect(slots.nth(0)).toHaveAttribute("tabindex", "0");
    await expect(slots.nth(1)).toHaveAttribute("tabindex", "-1");
    await expect(slots.nth(1)).toHaveAttribute("aria-label", "Digit 2");
    await expect(slots.nth(0)).not.toHaveAttribute("aria-label");
    await expect(slots.nth(3)).toHaveAttribute("enterkeyhint", "done");
    await expect(page.locator("#separator")).toHaveAttribute(
      "role",
      "separator",
    );
    const labelId = await page.locator("label[for=code]").getAttribute("id");
    expect(labelId).toBeTruthy();
    await expect(root).toHaveAttribute("aria-labelledby", labelId ?? "");
    await expect(page.locator("#code-hidden-input")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test("typing moves focus, filters, completes and Backspace goes back", async ({
    fixture,
  }) => {
    const page = await fixture("otp-field");
    const slots = page.locator(".slot");
    await slots.nth(2).click();
    await expect(slots.nth(0)).toBeFocused();
    await page.keyboard.type("1a2");
    await expect(page.locator("#invalid")).toHaveText("a");
    await expect(slots.nth(2)).toBeFocused();
    await expect(page.locator("#log")).toHaveText("12 input-change");
    await expect(page.locator(".code")).toHaveAttribute("data-filled", "");
    await page.keyboard.type("3");
    await page.keyboard.type("4");
    await expect(page.locator("#completed")).toHaveText("1234 input-change");
    await expect(page.locator(".code")).toHaveAttribute("data-complete", "");
    await expect(slots.nth(3)).toHaveAttribute("data-filled", "");
    await page.keyboard.press("Backspace");
    await expect(page.locator("#log")).toHaveText("123 keyboard");
    await expect(slots.nth(2)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(slots.nth(0)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(slots.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(slots.nth(3)).toBeFocused();
    await page.keyboard.press("Delete");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Delete");
    await expect(page.locator("#log")).toHaveText("12 keyboard");
  });

  test("paste fills from the focused slot", async ({ fixture }) => {
    const page = await fixture("otp-field");
    await page.evaluate(() => {
      const source = document.createElement("textarea");
      source.id = "clipboard-source";
      source.value = "98 76";
      document.body.append(source);
    });
    await page.locator("#clipboard-source").selectText();
    await page.keyboard.press("ControlOrMeta+C");
    await page.locator(".slot").nth(0).focus();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(page.locator("#completed")).toHaveText("9876 input-paste");
    await expect(page.locator(".slot").nth(3)).toBeFocused();
  });

  test("controlled value, validation type and cancel", async ({ fixture }) => {
    const page = await fixture("otp-field");
    const slots = page.locator(".controlled-slot");
    await expect(slots.nth(0)).toHaveValue("");
    await expect(page.locator(".controlled")).not.toHaveAttribute(
      "data-filled",
    );
    await slots.nth(0).focus();
    await page.keyboard.type("ab");
    await expect(page.locator("#controlled-value")).toHaveText("ab");
    await page.keyboard.type("x");
    await expect(page.locator("#controlled-value")).toHaveText("ab");
    await expect(slots.nth(2)).toHaveValue("");
  });

  test("mask, form value and autoSubmit", async ({ fixture }) => {
    const page = await fixture("otp-field");
    const slots = page.locator(".pin-slot");
    await expect(slots.nth(0)).toHaveAttribute("type", "password");
    await slots.nth(0).focus();
    await page.keyboard.type("42");
    await expect(page.locator("#submitted")).toHaveText("42");
  });
});
