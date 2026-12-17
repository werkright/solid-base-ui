import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const shown = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

/** The trigger the open popup is anchored to, read from the popover's horizontal position. */
const centeredUnder = (page: Page, popup: string, trigger: string) =>
  page.evaluate(
    ([popupSelector, triggerSelector]) => {
      const a = document
        .querySelector(triggerSelector)
        ?.getBoundingClientRect();
      const p = document.querySelector(popupSelector)?.getBoundingClientRect();
      if (!a || !p) return false;
      return Math.abs(a.left + a.width / 2 - (p.left + p.width / 2)) < 2;
    },
    [popup, trigger],
  );

test.describe("Controlled roots with several triggers", () => {
  test("Dialog opened from outside with a triggerId shows that trigger's payload", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    await page.locator("#d1").click();
    await expect(page.locator("#d-title")).toHaveText("Dialog 1");
    await page.locator("#d-close").click();
    await expect(page.locator("#d-popup")).toHaveCount(0);
    await page.locator("#d-open").click();
    await expect(page.locator("#d-title")).toHaveText("Dialog 2");
    await page.locator("#d-close").click();
    await expect(page.locator("#d-popup")).toHaveCount(0);
    await expect(page.locator("#log")).toHaveText(
      "dialog:true:d1,dialog:false:d1,dialog:false:d2",
    );
  });

  test("AlertDialog opened from outside with a triggerId shows that trigger's payload", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    await page.locator("#a-open").click();
    await expect(page.locator("#a-title")).toHaveText("Alert 2");
    await page.locator("#a-close").click();
    await expect(page.locator("#a-popup")).toHaveCount(0);
    await page.locator("#a1").click();
    await expect(page.locator("#a-title")).toHaveText("Alert 1");
    await page.locator("#a-close").click();
    await expect(page.locator("#a-popup")).toHaveCount(0);
  });

  test("Popover moves to another trigger while open and reports it", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    await page.locator("#p1").click();
    await expect.poll(() => shown(page, "#p-popup")).toBe(true);
    await expect.poll(() => centeredUnder(page, "#p-popup", "#p1")).toBe(true);
    await page.locator("#p3").click();
    await expect(page.locator("#log")).toHaveText(
      "popover:true:p1,popover:true:p3",
    );
    await expect(page.locator("#p3")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#p1")).toHaveAttribute("aria-expanded", "false");
    await expect.poll(() => centeredUnder(page, "#p-popup", "#p3")).toBe(true);
    await page.locator("#p3").click();
    await expect.poll(() => shown(page, "#p-popup")).toBe(false);
    await page.locator("#p-open").click();
    await expect.poll(() => shown(page, "#p-popup")).toBe(true);
    await expect.poll(() => centeredUnder(page, "#p-popup", "#p2")).toBe(true);
    await expect(page.locator("#p2")).toHaveAttribute("aria-expanded", "true");
  });

  test("PreviewCard moves to another trigger on hover while open", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    await page.locator("#c1").hover();
    await expect.poll(() => shown(page, "#c-popup")).toBe(true);
    await expect.poll(() => centeredUnder(page, "#c-popup", "#c1")).toBe(true);
    await page.locator("#c2").hover();
    await expect.poll(() => centeredUnder(page, "#c-popup", "#c2")).toBe(true);
    await expect(page.locator("#log")).toContainText("card:true:c2");
    await expect(page.locator("#c2")).toHaveAttribute("data-popup-open", "");
  });

  test("Tooltip measures its positioner again for each trigger", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    const width = () =>
      page.evaluate(
        () =>
          document.querySelector("#t-popup")?.getBoundingClientRect().width ??
          0,
      );
    await page.locator("#t1").hover();
    await expect(page.locator("#t-popup")).toHaveText("Short");
    await expect.poll(() => shown(page, "#t-popup")).toBe(true);
    const short = await width();
    // A raw move, the stale popup may cover the trigger.
    const box = await page.locator("#t2").boundingBox();
    if (!box) throw new Error("no trigger box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator("#t-popup")).toHaveText(/much longer/);
    await expect.poll(width).toBeGreaterThan(short + 100);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const popup = document.querySelector("#t-popup");
          return popup ? popup.scrollWidth <= popup.clientWidth : false;
        }),
      )
      .toBe(true);
  });

  test("Tooltip opened from outside anchors to that trigger and follows a hover", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    await page.locator("#t-open").click();
    await expect.poll(() => shown(page, "#t-popup")).toBe(true);
    await expect(page.locator("#t-popup")).toHaveText(/much longer/);
    await expect.poll(() => centeredUnder(page, "#t-popup", "#t2")).toBe(true);
    await page.locator("#t1").hover();
    await expect(page.locator("#t-popup")).toHaveText("Short");
    await expect.poll(() => centeredUnder(page, "#t-popup", "#t1")).toBe(true);
  });

  test("Popover opened from outside anchors to that trigger", async ({
    fixture,
  }) => {
    const page = await fixture("controlled-triggers");
    await page.locator("#p-open").click();
    await expect.poll(() => shown(page, "#p-popup")).toBe(true);
    await expect.poll(() => centeredUnder(page, "#p-popup", "#p2")).toBe(true);
    await expect(page.locator("#p2")).toHaveAttribute("aria-expanded", "true");
  });
});
