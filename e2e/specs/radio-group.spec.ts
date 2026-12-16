import { expect, test } from "./fixture";

test.describe("RadioGroup", () => {
  test("roving focus with arrows selects and skips disabled", async ({
    fixture,
  }) => {
    const page = await fixture("radio-group");
    const group = page.locator("#size");
    await expect(group).toHaveAttribute("role", "radiogroup");
    const [s, m, l] = [
      "#size [role=radio] >> nth=0",
      "#size [role=radio] >> nth=1",
      "#size [role=radio] >> nth=2",
    ].map((sel) => page.locator(sel));
    await expect(m).toHaveAttribute("tabindex", "0");
    await expect(s).toHaveAttribute("tabindex", "-1");
    await m.focus();
    await page.keyboard.press("ArrowDown");
    await expect(l).toBeFocused();
    await expect(l).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("#size-state")).toHaveText("l");
    await page.keyboard.press("ArrowRight");
    await expect(s).toBeFocused();
    await expect(page.locator("#size-state")).toHaveText("s");
    await page.keyboard.press("ArrowUp");
    await expect(l).toBeFocused();
    await expect(l).toHaveAttribute("tabindex", "0");
    await expect(s).toHaveAttribute("tabindex", "-1");
    const plan = page.locator("#plan [role=radio]");
    await expect(plan.nth(0)).toHaveAttribute("tabindex", "0");
    await plan.nth(0).click();
    await page.keyboard.press("ArrowDown");
    await expect(plan.nth(2)).toBeFocused();
    await expect(plan.nth(2)).toHaveAttribute("aria-checked", "true");
    await expect(plan.nth(1)).toHaveAttribute("data-disabled", "");
  });

  test("legend labels the group, required blocks submit, values submitted", async ({
    fixture,
  }) => {
    const page = await fixture("radio-group");
    const plan = page.locator("#plan");
    await expect(plan).toHaveAttribute("aria-labelledby", "plan-legend");
    await expect(plan).toHaveAttribute("aria-required", "true");
    await page.locator("#submit").click();
    await expect(plan).toHaveAttribute("data-invalid", "");
    await expect(page.locator("#plan-error")).not.toHaveText("");
    await expect(page.locator("#plan [role=radio]").nth(0)).toBeFocused();
    await expect(page.locator("#submitted")).toHaveText("");
    await page.locator("#plan [role=radio]").nth(2).click();
    await expect(plan).not.toHaveAttribute("data-invalid", "");
    await expect(page.locator("#plan-error")).toHaveCount(0);
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText('{"plan":"team"}');
  });
});
