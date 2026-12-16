import { expect, test } from "./fixture";

test.describe("Collapsible", () => {
  test("trigger toggles the panel by mouse and keyboard with ARIA and data attributes", async ({
    fixture,
  }) => {
    const page = await fixture("collapsible");
    const trigger = page.locator("#basic-trigger");
    const root = page.locator("#basic");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).not.toHaveAttribute("aria-controls");
    await expect(root).toHaveAttribute("data-closed", "");
    await expect(page.locator("#basic-panel")).toHaveCount(0);
    const handle = await trigger.elementHandle();
    await trigger.click();
    await expect(page.locator("#log")).toHaveText("clicked");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("aria-controls", "basic-panel");
    await expect(trigger).toHaveAttribute("data-panel-open", "");
    await expect(root).toHaveAttribute("data-open", "");
    const panel = page.locator("#basic-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("data-open", "");
    await expect(panel).not.toHaveAttribute("data-starting-style");
    await expect(panel).toHaveAttribute(
      "style",
      /--collapsible-panel-height: auto/,
    );
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toHaveCount(0);
    await page.keyboard.press(" ");
    await expect(page.locator("#basic-panel")).toBeVisible();
    expect(
      await handle?.evaluate((el) => el.isConnected),
      "trigger element kept",
    ).toBe(true);
  });

  test("close animates the measured height to zero before unmounting", async ({
    fixture,
  }) => {
    const page = await fixture("collapsible");
    await page.locator("#basic-trigger").click();
    const panel = page.locator("#basic-panel");
    await expect(panel).toHaveAttribute(
      "style",
      /--collapsible-panel-height: auto/,
    );
    const full = await panel.evaluate((el) => el.scrollHeight);
    // Records every attribute state of the panel until it leaves the DOM.
    await panel.evaluate((el) => {
      const seen: string[] = [];
      Reflect.set(window, "__panelStates", seen);
      const record = () =>
        seen.push(
          `${el.style.getPropertyValue("--collapsible-panel-height")}|${el.hasAttribute("data-ending-style")}|${el.isConnected}`,
        );
      new MutationObserver(record).observe(el, { attributes: true });
      new MutationObserver(() => {
        if (!el.isConnected) record();
      }).observe(el.parentElement ?? document.body, { childList: true });
    });
    await page.locator("#basic-trigger").click();
    await expect(panel).toHaveCount(0);
    const states: string[] = await page.evaluate(() =>
      Reflect.get(window, "__panelStates"),
    );
    const ending = states.find((entry) => entry.endsWith("|true|true"));
    expect(ending, states.join(" ")).toBe(`${full}px|true|true`);
    expect(states.at(-1), states.join(" ")).toMatch(/\|false$/);
  });

  test("controlled state, keepMounted and change details", async ({
    fixture,
  }) => {
    const page = await fixture("collapsible");
    const panel = page.locator("#controlled-panel");
    await expect(panel).toBeAttached();
    await expect(panel).toBeHidden();
    await expect(panel).toHaveAttribute("hidden", "");
    await page.locator("#controlled-trigger").click();
    await expect(page.locator("#log")).toHaveText("true trigger-press");
    await expect(panel).toBeVisible();
    await page.locator("#external").click();
    await expect(page.locator("#controlled-trigger")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(panel).toBeHidden();
  });

  test("cancel keeps it closed, disabled blocks the trigger and its onClick", async ({
    fixture,
  }) => {
    const page = await fixture("collapsible");
    await page.locator("#canceled-trigger").click();
    await expect(page.locator("#canceled-trigger")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(page.locator("#canceled-panel")).toHaveCount(0);
    const disabled = page.locator("#disabled-trigger");
    await expect(disabled).toBeDisabled();
    await expect(disabled).toHaveAttribute("data-disabled", "");
    await disabled.click({ force: true });
    await expect(page.locator("#log")).toHaveText("none");
    await expect(disabled).toHaveAttribute("aria-expanded", "false");
  });

  test("render prop trigger, defaultOpen without mount animation, hidden until found", async ({
    fixture,
  }) => {
    const page = await fixture("collapsible");
    const trigger = page.locator("#render-trigger");
    await expect(trigger).toHaveJSProperty("tagName", "SPAN");
    await expect(trigger).toHaveAttribute("role", "button");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator("#found-panel");
    await expect(panel).toBeVisible();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toHaveAttribute("hidden", "until-found");
    await expect(panel).toBeAttached();
    await panel.evaluate((el) => el.dispatchEvent(new Event("beforematch")));
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(panel).not.toHaveAttribute("hidden");
    await expect(panel).not.toHaveAttribute("data-starting-style");
  });
});
