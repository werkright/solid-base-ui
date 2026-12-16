import { expect, test } from "./fixture";

test.describe("Accordion", () => {
  test("single mode: one panel open, ARIA wiring and data attributes", async ({
    fixture,
  }) => {
    const page = await fixture("accordion");
    const root = page.locator("#single");
    await expect(root).toHaveAttribute("data-orientation", "vertical");
    await expect(root).not.toHaveAttribute("role");
    const one = page.locator("#trigger-one");
    await expect(one).toHaveAttribute("aria-expanded", "true");
    await expect(one).toHaveAttribute("aria-controls", "panel-one");
    await expect(one).toHaveAttribute("data-panel-open", "");
    await expect(page.locator("#item-one")).toHaveAttribute("data-open", "");
    await expect(page.locator("#item-one")).toHaveAttribute("data-index", "0");
    await expect(page.locator("#item-two")).toHaveAttribute("data-index", "1");
    await expect(page.locator("#item-two")).toHaveAttribute("data-closed", "");
    await expect(page.locator("#item-two")).toHaveAttribute("data-hidden", "");
    const panel = page.locator("#panel-one");
    await expect(panel).toHaveAttribute("role", "region");
    await expect(panel).toHaveAttribute("aria-labelledby", "trigger-one");
    await expect(panel).toHaveCSS("animation-name", "none");
    await expect(one.locator("xpath=..")).toHaveJSProperty("tagName", "H3");

    await page.locator("#trigger-two").click();
    await expect(page.locator("#panel-two")).toBeVisible();
    await expect(page.locator("#panel-two")).toHaveCSS(
      "animation-name",
      "grow",
    );
    await expect(page.locator("#panel-one")).toHaveCount(0);
    await expect(one).toHaveAttribute("aria-expanded", "false");
    await page.locator("#trigger-two").click();
    await expect(page.locator("#panel-two")).toHaveCount(0);
  });

  test("keyboard: Tab moves between triggers, Enter and Space toggle, disabled item is skipped", async ({
    fixture,
  }) => {
    const page = await fixture("accordion");
    await page.locator("#trigger-one").focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#trigger-one")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#trigger-two")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#trigger-two")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.keyboard.press(" ");
    await expect(page.locator("#trigger-two")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(page.locator("#trigger-three")).toBeDisabled();
    await expect(page.locator("#trigger-three")).toHaveAttribute(
      "data-disabled",
      "",
    );
  });

  test("multiple, controlled, canceled item and hidden until found", async ({
    fixture,
  }) => {
    const page = await fixture("accordion");
    await expect(page.locator("#value")).toHaveText("b");
    await page.locator("#trigger-a").click();
    await expect(page.locator("#value")).toHaveText("b,a");
    await expect(page.locator("#panel-a")).toBeVisible();
    await expect(page.locator("#panel-b")).toBeVisible();
    await page.locator("#trigger-b").click();
    await expect(page.locator("#value")).toHaveText("a");
    await expect(page.locator("#panel-b")).toHaveAttribute(
      "hidden",
      "until-found",
    );
    await page.locator("#trigger-c").click();
    await expect(page.locator("#value")).toHaveText("a");
    await expect(page.locator("#trigger-c")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await page
      .locator("#panel-b")
      .evaluate((el) => el.dispatchEvent(new Event("beforematch")));
    await expect(page.locator("#value")).toHaveText("a,b");
    await expect(page.locator("#panel-b")).toBeVisible();
    await page
      .locator("#panel-c")
      .evaluate((el) => el.dispatchEvent(new Event("beforematch")));
    await expect(page.locator("#panel-c")).toHaveAttribute(
      "hidden",
      "until-found",
    );
  });
});
