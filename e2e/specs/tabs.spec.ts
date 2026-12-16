import { expect, test } from "./fixture";

test.describe("Tabs", () => {
  test("ARIA wiring, data attributes, click selection and indicator variables", async ({
    fixture,
  }) => {
    const page = await fixture("tabs");
    const list = page.locator("#basic-list");
    await expect(list).toHaveAttribute("role", "tablist");
    await expect(list).not.toHaveAttribute("aria-orientation");
    await expect(list).toHaveAttribute("data-orientation", "horizontal");
    const one = page.locator("#tab-one");
    await expect(one).toHaveAttribute("aria-selected", "true");
    await expect(one).toHaveAttribute("data-active", "");
    await expect(one).toHaveAttribute("tabindex", "0");
    await expect(one).toHaveAttribute("aria-controls", "panel-one");
    await expect(page.locator("#tab-three")).toHaveAttribute("tabindex", "-1");
    await expect(page.locator("#tab-two")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await expect(page.locator("#tab-two")).toHaveAttribute("data-disabled", "");
    const panel = page.locator("#panel-one");
    await expect(panel).toHaveAttribute("role", "tabpanel");
    await expect(panel).toHaveAttribute("aria-labelledby", "tab-one");
    await expect(panel).toHaveAttribute("tabindex", "0");
    await expect(panel).toHaveAttribute("data-index", "0");
    await expect(page.locator("#panel-two")).toHaveCount(0);
    await expect(page.locator("#panel-three")).toBeHidden();
    await expect(page.locator("#panel-three")).toHaveAttribute(
      "data-hidden",
      "",
    );
    const indicator = page.locator("#indicator");
    await expect(indicator).toBeVisible();
    const left = () =>
      indicator.evaluate((el) =>
        parseFloat(el.style.getPropertyValue("--active-tab-left")),
      );
    const oneLeft = await one.evaluate((el) => el.offsetLeft);
    await expect.poll(left).toBeCloseTo(oneLeft, 0);

    await page.locator("#tab-two").click({ force: true });
    await expect(page.locator("#tab-two")).toHaveAttribute(
      "aria-selected",
      "false",
    );
    await page.locator("#tab-three").click();
    await expect(page.locator("#tab-three")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#panel-three")).toBeVisible();
    await expect(page.locator("#panel-one")).toHaveCount(0);
    await expect(page.locator("#basic")).toHaveAttribute(
      "data-activation-direction",
      "right",
    );
    const threeLeft = await page
      .locator("#tab-three")
      .evaluate((el) => el.offsetLeft);
    await expect.poll(left).toBeCloseTo(threeLeft, 0);
    await expect(indicator).toHaveAttribute(
      "data-activation-direction",
      "right",
    );
  });

  test("keyboard: arrows rove including disabled tabs, Home, End, loop, manual activation", async ({
    fixture,
  }) => {
    const page = await fixture("tabs");
    await page.locator("#tab-one").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#tab-two")).toBeFocused();
    await expect(page.locator("#tab-two")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("#tab-one")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#tab-three")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#tab-one")).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.locator("#tab-three")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#tab-three")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.keyboard.press("Home");
    await page.keyboard.press(" ");
    await expect(page.locator("#tab-one")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#basic")).toHaveAttribute(
      "data-activation-direction",
      "left",
    );
    await page.keyboard.press("Tab");
    await expect(page.locator("#panel-one")).toBeFocused();
  });

  test("vertical, controlled, activateOnFocus without loop, change details", async ({
    fixture,
  }) => {
    const page = await fixture("tabs");
    await expect(page.locator("#controlled [role=tablist]")).toHaveAttribute(
      "aria-orientation",
      "vertical",
    );
    await expect(page.locator("#tab-b")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.locator("#tab-b").focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#tab-c")).toBeFocused();
    await expect(page.locator("#tab-c")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#log")).toHaveText("c none down");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#tab-c")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#tab-c")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#tab-a")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#controlled")).toHaveAttribute(
      "data-activation-direction",
      "up",
    );
    await page.locator("#external").click();
    await expect(page.locator("#tab-c")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#tab-c")).toHaveAttribute("tabindex", "0");
  });

  test("uncontrolled default that matches no tab falls back to the first enabled tab", async ({
    fixture,
  }) => {
    const page = await fixture("tabs");
    await expect(page.locator("#tab-x")).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("#panel-x")).toBeVisible();
    await expect(page.locator("#log")).toHaveText("fallback x initial");
  });
});
