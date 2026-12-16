import { expect, test } from "./fixture";

test.describe("Toggle", () => {
  test("uncontrolled, controlled, canceled, disabled and default pressed", async ({
    fixture,
  }) => {
    const page = await fixture("toggle");
    const plain = page.locator("#plain");
    await expect(plain).toHaveAttribute("type", "button");
    await expect(plain).toHaveAttribute("aria-pressed", "false");
    await expect(plain).not.toHaveAttribute("data-pressed");
    await plain.click();
    await expect(plain).toHaveAttribute("aria-pressed", "true");
    await expect(plain).toHaveAttribute("data-pressed", "");
    await page.keyboard.press(" ");
    await expect(plain).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Enter");
    await expect(plain).toHaveAttribute("aria-pressed", "true");

    await page.locator("#controlled").click();
    await expect(page.locator("#log")).toHaveText("true none");
    await expect(page.locator("#controlled")).toHaveAttribute(
      "data-pressed",
      "",
    );

    await page.locator("#canceled").click();
    await expect(page.locator("#canceled")).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    const disabled = page.locator("#disabled");
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveAttribute("data-disabled", "");
    await disabled.click({ force: true });
    await expect(page.locator("#log")).toHaveText("true none");

    await expect(page.locator("#default")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
