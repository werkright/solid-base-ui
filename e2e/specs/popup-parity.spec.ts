import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

const shown = (page: Page, popup: string) =>
  page
    .locator(popup)
    .evaluate((el) => el.closest("[popover]")?.matches(":popover-open"));

test.describe("Popup parity with Base UI", () => {
  test("Portal renders its container element with class, style and render", async ({
    fixture,
  }) => {
    const page = await fixture("popup-parity");
    const html = await (await page.request.get("/popup-parity")).text();
    expect(html, "portals render nothing on the server").not.toContain(
      "portal-element",
    );
    await page.locator("#portal-trigger").click();
    await expect.poll(() => shown(page, "#portal-popup")).toBe(true);
    const portal = page.locator("#portal-class");
    await expect(portal).toHaveAttribute("data-base-ui-portal", "");
    await expect(portal).toHaveClass("portal-element object");
    expect(
      await portal.evaluate((el) => ({
        inBody: el.parentElement === document.body,
        mark: el.style.getPropertyValue("--portal-mark"),
        holdsPopup: Boolean(el.querySelector("#portal-popup")),
      })),
    ).toEqual({ inBody: true, mark: "1", holdsPopup: true });

    // A portal inside another renders in place, still with its own element.
    await page.locator("#nested-trigger").hover();
    await expect.poll(() => shown(page, "#nested-popup")).toBe(true);
    const nested = page.locator("#nested-portal");
    await expect(nested).toHaveAttribute("data-base-ui-portal", "");
    expect(
      await nested.evaluate(
        (el) => el.parentElement?.closest("#portal-class") !== null,
      ),
    ).toBe(true);
    await page.keyboard.press("Escape");

    await page.locator("#render-trigger").click();
    await expect.poll(() => shown(page, "#render-popup")).toBe(true);
    const rendered = page.locator("#portal-render");
    expect(await rendered.evaluate((el) => el.localName)).toBe("section");
    await expect(rendered).toHaveAttribute("data-base-ui-portal", "");
  });

  test("Arrow reports data-uncentered when clamped to the popup", async ({
    fixture,
  }) => {
    const page = await fixture("popup-parity");
    await page.locator("#centered-trigger").click();
    await expect.poll(() => shown(page, "#centered-popup")).toBe(true);
    await expect(page.locator("#centered-arrow")).toHaveAttribute(
      "data-side",
      "bottom",
    );
    await expect(page.locator("#centered-arrow")).not.toHaveAttribute(
      "data-uncentered",
    );
    await page.keyboard.press("Escape");
    await page.locator("#wide-trigger").click();
    await expect.poll(() => shown(page, "#wide-popup")).toBe(true);
    const arrow = page.locator("#wide-arrow");
    await expect(arrow).toHaveAttribute("data-uncentered", "");
    const arrowBox = (await arrow.boundingBox())!;
    const popupBox = (await page.locator("#wide-popup").boundingBox())!;
    // Clamped inside the narrow popup, the default arrowPadding of 5 from its far edge.
    expect(arrowBox.x + arrowBox.width).toBeCloseTo(
      popupBox.x + popupBox.width - 5,
      0,
    );
  });

  test("Positioner reports data-anchor-hidden when its anchor is clipped", async ({
    fixture,
  }) => {
    const page = await fixture("popup-parity");
    await page.locator("#scroll-trigger").click();
    await expect.poll(() => shown(page, "#scroll-popup")).toBe(true);
    const positioner = page.locator("#scroll-positioner");
    await expect(positioner).not.toHaveAttribute("data-anchor-hidden");
    await page.locator("#scroller").evaluate((el) => (el.scrollTop = 300));
    await expect(positioner).toHaveAttribute("data-anchor-hidden", "");
    await page.locator("#scroller").evaluate((el) => (el.scrollTop = 0));
    await expect(positioner).not.toHaveAttribute("data-anchor-hidden");
  });

  test("required Select, Combobox and Autocomplete carry data-required", async ({
    fixture,
  }) => {
    const page = await fixture("popup-parity");
    for (const id of [
      "#select-required",
      "#combobox-required",
      "#combobox-trigger-required",
      "#autocomplete-required",
      "#autocomplete-trigger-required",
    ])
      await expect(page.locator(id)).toHaveAttribute("data-required", "");
    await expect(page.locator("#select-optional")).not.toHaveAttribute(
      "data-required",
    );
  });
});
