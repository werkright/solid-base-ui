import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const shown = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate((el) => el.closest("[popover]")?.matches(":popover-open"));

const box = async (page: Page, selector: string) =>
  (await page.locator(selector).boundingBox())!;

test.describe("Popup handles, nesting and extras", () => {
  test("popover handle: detached triggers switch the anchor and payload, imperative open and close", async ({
    fixture,
  }) => {
    const page = await fixture("popup-extras");
    await page.locator("#pop-a").click();
    await expect.poll(() => shown(page, "#pop")).toBe(true);
    await expect(page.locator("[data-current] #pop-title")).toHaveText("Alpha");
    await expect(page.locator("#pop-a")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.waitForTimeout(200);
    const widthA = (await box(page, "#pop")).width;
    await page.locator("#pop-b").click();
    await expect(page.locator("[data-current] #pop-title")).toHaveText(
      "Beta, a much longer title that widens the popup",
    );
    await expect(page.locator("#pop")).toHaveAttribute(
      "data-instant",
      "trigger-change",
    );
    await expect(page.locator("#pop-viewport")).toHaveAttribute(
      "data-activation-direction",
      "right",
    );
    await expect(page.locator("#pop-a")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(page.locator("#pop-b")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(await shown(page, "#pop")).toBe(true);
    await expect
      .poll(async () => (await box(page, "#pop")).x)
      .toBeCloseTo((await box(page, "#pop-b")).x, -1);
    await expect
      .poll(() =>
        page
          .locator("#pop")
          .evaluate((el) => el.style.getPropertyValue("--popup-width")),
      )
      .toBe("auto");
    expect((await box(page, "#pop")).width).toBeGreaterThan(widthA);
    await page.locator("#pop-close").click();
    await expect.poll(() => shown(page, "#pop")).toBe(false);
    await page.locator("#pop-open-b").click();
    await expect.poll(() => shown(page, "#pop")).toBe(true);
    await expect(page.locator("#log")).toHaveText(
      "popover:true:imperative-action",
    );
    await expect(page.locator("[data-current] #pop-title")).toHaveText(
      "Beta, a much longer title that widens the popup",
    );
  });

  test("a modal popover hides the page from assistive tech, nested tooltip and menu keep it open", async ({
    fixture,
  }) => {
    const page = await fixture("popup-extras");
    await page.locator("#modal-trigger").click();
    await expect.poll(() => shown(page, "#modal")).toBe(true);
    await expect(page.locator("main")).toHaveAttribute("aria-hidden", "true");
    // Outside elements get no hover while it is open, like Base UI's internal backdrop.
    const outside = await box(page, "#tip-a");
    await page.mouse.move(outside.x + 5, outside.y + 5);
    await page.waitForTimeout(100);
    expect(await shown(page, "#tip")).toBe(false);
    await page.locator("#nested-tip-trigger").hover();
    await expect.poll(() => shown(page, "#nested-tip")).toBe(true);
    await page.locator("#nested-tip").click();
    expect(await shown(page, "#modal")).toBe(true);
    await page.locator("#nested-menu-trigger").click();
    await expect.poll(() => shown(page, "#nested-menu")).toBe(true);
    await page.locator("#nested-item").click();
    await expect(page.locator("#picked")).toHaveText("nested");
    await expect.poll(() => shown(page, "#nested-menu")).toBe(false);
    expect(await shown(page, "#modal")).toBe(true);
    await page.locator("#modal-close").click();
    await expect.poll(() => shown(page, "#modal")).toBe(false);
    await expect(page.locator("main")).not.toHaveAttribute("aria-hidden");
  });

  test("tooltip handle: detached triggers, payload and imperative open", async ({
    fixture,
  }) => {
    const page = await fixture("popup-extras");
    await page.locator("#tip-a").hover();
    await expect.poll(() => shown(page, "#tip")).toBe(true);
    await expect(page.locator("#tip")).toHaveText("Tip A");
    await page.locator("#tip-b").hover();
    await expect(page.locator("#tip")).toHaveText("Tip B");
    await expect(page.locator("#tip-b")).toHaveAttribute("data-popup-open", "");
    await expect(page.locator("#tip-a")).not.toHaveAttribute("data-popup-open");
    await page.mouse.move(5, 5);
    await expect.poll(() => shown(page, "#tip")).toBe(false);
    await page.locator("#tip-open-b").click();
    await expect.poll(() => shown(page, "#tip")).toBe(true);
    await expect(page.locator("#tip")).toHaveText("Tip B");
  });

  test("tooltip trackCursorAxis x follows the pointer along the trigger", async ({
    fixture,
  }) => {
    const page = await fixture("popup-extras");
    const trigger = await box(page, "#track-trigger");
    const y = trigger.y + trigger.height / 2;
    await page.mouse.move(trigger.x + 40, y);
    await expect.poll(() => shown(page, "#track")).toBe(true);
    await expect(page.locator("#track-positioner")).toHaveAttribute(
      "data-instant",
      "tracking-cursor",
    );
    const center = async () => {
      const popup = await box(page, "#track");
      return popup.x + popup.width / 2;
    };
    await expect.poll(center).toBeCloseTo(trigger.x + 40, -1);
    await page.mouse.move(trigger.x + 320, y, { steps: 5 });
    await expect.poll(center).toBeCloseTo(trigger.x + 320, -1);
    const popup = await box(page, "#track");
    expect(popup.y + popup.height).toBeLessThanOrEqual(trigger.y + 1);
  });

  test("preview card handle: detached triggers and imperative open", async ({
    fixture,
  }) => {
    const page = await fixture("popup-extras");
    await page.locator("#card-b").hover();
    await expect.poll(() => shown(page, "#card")).toBe(true);
    await expect(page.locator("#card")).toHaveText("Card B");
    await page.mouse.move(5, 5);
    await expect
      .poll(() => shown(page, "#card"), { timeout: 3000 })
      .toBe(false);
    await page.locator("#card-open-a").click();
    await expect.poll(() => shown(page, "#card")).toBe(true);
    await expect(page.locator("#card")).toHaveText("Card A");
    await expect(page.locator("#card-a")).toHaveAttribute(
      "data-popup-open",
      "",
    );
  });

  test("menu: onItemHighlighted, data-instant, preventUnmountOnClose with actions.unmount", async ({
    fixture,
  }) => {
    const page = await fixture("popup-extras");
    await page.locator("#menu-trigger").focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => shown(page, "#menu")).toBe(true);
    await expect(page.locator("#menu-positioner")).toHaveAttribute(
      "data-instant",
      "click",
    );
    await page.locator("#item-2").hover();
    await expect(page.locator("#highlights")).toContainText(
      "item-2:pointer:Two",
    );
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#highlights")).toContainText(
      "item-1:keyboard:First",
    );
    await page.keyboard.press("Escape");
    await expect(page.locator("#log")).toHaveText("menu:false:escape-key");
    await expect(page.locator("#menu")).toHaveAttribute("data-closed", "");
    await expect(page.locator("#menu-positioner")).toHaveAttribute(
      "data-instant",
      "dismiss",
    );
    await page.waitForTimeout(400);
    expect(await shown(page, "#menu")).toBe(true);
    await expect(page.locator("#highlights")).toContainText("none:");
    await page.locator("#menu-unmount").click();
    await expect.poll(() => shown(page, "#menu")).toBe(false);
  });

  test("context menu: releasing the right button over an item activates it on macOS only", async ({
    fixture,
    page,
  }) => {
    const drag = async () => {
      const area = await box(page, "#area");
      await page.mouse.move(area.x + 20, area.y + 20);
      await page.mouse.down({ button: "right" });
      await expect.poll(() => shown(page, "#cm")).toBe(true);
      const item = await box(page, "#cm-paste");
      await page.mouse.move(item.x + 10, item.y + item.height / 2, {
        steps: 5,
      });
      await page.mouse.up({ button: "right" });
    };
    await fixture("popup-extras");
    await drag();
    await page.waitForTimeout(200);
    await expect(page.locator("#picked")).toHaveText("none");
    expect(await shown(page, "#cm")).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => shown(page, "#cm")).toBe(false);

    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "platform", {
        get: () => "MacIntel",
      }),
    );
    await fixture("popup-extras");
    await drag();
    await expect(page.locator("#picked")).toHaveText("paste");
    await expect.poll(() => shown(page, "#cm")).toBe(false);
  });
});
