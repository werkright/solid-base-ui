import { expect, test } from "./fixture";

test.describe("NumberField", () => {
  test("renders ARIA and data attributes", async ({ fixture }) => {
    const page = await fixture("number-field");
    const input = page.locator("#amount-input");
    await expect(input).toHaveValue("10");
    await expect(input).toHaveAttribute("aria-roledescription", "Number field");
    await expect(input).toHaveAttribute("inputmode", "numeric");
    await expect(input).toHaveAttribute("autocomplete", "off");
    await expect(page.locator("#amount-group")).toHaveAttribute(
      "role",
      "group",
    );
    await expect(page.locator("#inc")).toHaveAttribute(
      "aria-label",
      "Increase",
    );
    await expect(page.locator("#inc")).toHaveAttribute(
      "aria-controls",
      "amount-input",
    );
    await expect(page.locator("#inc")).toHaveAttribute("tabindex", "-1");
    await expect(page.locator("#scrub")).toHaveAttribute(
      "role",
      "presentation",
    );
    await expect(page.locator("#price-input")).toHaveValue(/^1\.234,50\s€$/);
  });

  test("keyboard steps, modifiers and boundaries", async ({ fixture }) => {
    const page = await fixture("number-field");
    const input = page.locator("#amount-input");
    await input.focus();
    await page.keyboard.press("ArrowUp");
    await expect(input).toHaveValue("11");
    await expect(page.locator("#log")).toHaveText("11 keyboard 1");
    await expect(page.locator("#committed")).toHaveText("11 keyboard");
    await page.keyboard.press("Shift+ArrowDown");
    await expect(input).toHaveValue("1");
    await page.keyboard.press("Alt+ArrowUp");
    await expect(input).toHaveValue("1.1");
    await page.keyboard.press("End");
    await expect(input).toHaveValue("20");
    await expect(page.locator("#inc")).toHaveAttribute("data-disabled", "");
    await expect(page.locator("#inc")).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("ArrowUp");
    await expect(input).toHaveValue("20");
    await page.keyboard.press("Home");
    await expect(input).toHaveValue("0");
    await expect(page.locator("#dec")).toHaveAttribute("data-disabled", "");
  });

  test("typing filters characters, parses and commits on blur", async ({
    fixture,
  }) => {
    const page = await fixture("number-field");
    const input = page.locator("#amount-input");
    await input.fill("");
    await expect(page.locator("#log")).toHaveText("null input-clear");
    await input.pressSequentially("1a5");
    await expect(input).toHaveValue("15");
    await expect(page.locator("#log")).toHaveText("15 input-change");
    await page.keyboard.press("Tab");
    await expect(page.locator("#committed")).toHaveText("15 input-blur");
    await input.fill("99");
    await page.keyboard.press("Tab");
    await expect(input).toHaveValue("20");
    const price = page.locator("#price-input");
    await price.fill("2.000,25 €");
    await page.keyboard.press("Tab");
    await expect(price).toHaveValue(/^2\.000,25\s€$/);
  });

  test("buttons step and press and hold repeats", async ({ fixture }) => {
    const page = await fixture("number-field");
    const input = page.locator("#amount-input");
    await page.locator("#inc").click();
    await expect(input).toHaveValue("11");
    await expect(page.locator("#log")).toHaveText("11 increment-press 1");
    await expect(input).toBeFocused();
    await page.locator("#dec").click();
    await expect(input).toHaveValue("10");
    const box = (await page.locator("#inc").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    const held = Number(await input.inputValue());
    expect(held).toBeGreaterThan(12);
    await expect(page.locator("#committed")).toHaveText(
      `${held} increment-press`,
    );
  });

  test("wheel scrubs while focused", async ({ fixture }) => {
    const page = await fixture("number-field");
    const input = page.locator("#wheel-input");
    await input.hover();
    await page.mouse.wheel(0, -100);
    await expect(input).toHaveValue("1");
    await input.focus();
    await page.mouse.wheel(0, -100);
    await expect(input).toHaveValue("1.5");
    await page.mouse.wheel(0, 100);
    await expect(input).toHaveValue("1");
  });

  test("scrub area changes the value by dragging", async ({
    fixture,
    browserName,
  }) => {
    // Playwright's Firefox reports unusable movementX under pointer lock, real input works.
    test.skip(browserName === "firefox");
    const page = await fixture("number-field");
    const box = (await page.locator("#scrub").boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + box.height / 2);
    await page.mouse.down();
    await expect(page.locator(".amount")).toHaveAttribute("data-scrubbing", "");
    for (let i = 1; i <= 4; i += 1)
      await page.mouse.move(box.x + 5 + i * 3, box.y + box.height / 2);
    await page.mouse.up();
    await expect(page.locator(".amount")).not.toHaveAttribute("data-scrubbing");
    expect(
      Number(await page.locator("#amount-input").inputValue()),
    ).toBeGreaterThan(10);
    await expect(page.locator("#committed")).toHaveText(/scrub$/);
  });

  test("controlled value with cancel, disabled, Field and form", async ({
    fixture,
  }) => {
    const page = await fixture("number-field");
    await page.locator("#controlled-inc").click();
    await page.locator("#controlled-inc").click();
    await expect(page.locator("#controlled-value")).toHaveText("7");
    await page.locator("#controlled-inc").click();
    await expect(page.locator("#controlled-input")).toHaveValue("7");
    await expect(page.locator("#disabled-input")).toBeDisabled();
    await expect(page.locator(".disabled")).toHaveAttribute(
      "data-disabled",
      "",
    );
    await expect(page.locator("#quantity-input")).toHaveAttribute(
      "aria-labelledby",
      "quantity-label",
    );
    await expect(page.locator(".quantity")).toHaveAttribute(
      "data-required",
      "",
    );
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText("2");
  });

  test("iOS gets the decimal keyboard, or text when negatives are allowed", async ({
    fixture,
    page,
  }) => {
    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "platform", {
        get: () => "iPhone",
      }),
    );
    await fixture("number-field");
    await expect(page.locator("#amount-input")).toHaveAttribute(
      "inputmode",
      "decimal",
    );
    await expect(page.locator("#wheel-input")).toHaveAttribute(
      "inputmode",
      "text",
    );
  });
});
