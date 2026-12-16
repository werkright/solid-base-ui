import { expect, test } from "./fixture";

test("native, disabled, focusable when disabled and non native buttons", async ({
  fixture,
}) => {
  const page = await fixture("button");
  const plain = page.locator("#plain");
  await expect(plain).toHaveAttribute("type", "button");
  await plain.click();
  await expect(plain).toHaveText("Clicked 1");

  const disabled = page.locator("#disabled");
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveAttribute("data-disabled", "");

  const soft = page.locator("#soft");
  await expect(soft).not.toHaveAttribute("disabled");
  await expect(soft).toHaveAttribute("aria-disabled", "true");
  await soft.focus();
  await expect(soft).toBeFocused();
  await soft.click({ force: true });
  await expect(plain).toHaveText("Clicked 1");

  const div = page.locator("#div");
  await expect(div).toHaveAttribute("role", "button");
  await expect(div).toHaveAttribute("tabindex", "0");
  await div.focus();
  await page.keyboard.press("Enter");
  await expect(plain).toHaveText("Clicked 2");
  await page.keyboard.press(" ");
  await expect(plain).toHaveText("Clicked 3");
});
