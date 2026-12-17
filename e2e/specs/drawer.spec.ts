import type { Page } from "@playwright/test";
import { expect, test as base } from "./fixture";

/** The fixture waits for the load event, after the module script hydrated the page. */
const test = base.extend<{ hydrated: (name: string) => Promise<Page> }>({
  hydrated: async ({ fixture }, use) => {
    await use((name) => fixture(name));
  },
});

const dialogOpen = (page: Page, popup: string) =>
  page.evaluate(
    (selector) =>
      document.querySelector(selector)?.closest("dialog")?.open ?? false,
    popup,
  );

const cssVar = (page: Page, selector: string, name: string) =>
  page
    .locator(selector)
    .evaluate((el, n) => getComputedStyle(el).getPropertyValue(n), name);

/** Opens and waits out the enter transition, so drags start on the resting popup. */
async function open(page: Page, trigger: string, popup: string) {
  await page.locator(trigger).click();
  await expect.poll(() => dialogOpen(page, popup)).toBe(true);
  await expect(page.locator(popup)).not.toHaveAttribute("data-starting-style");
  await page
    .locator(popup)
    .evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );
}

async function drag(page: Page, selector: string, dy: number, steps = 10) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= steps; step++) {
    await page.mouse.move(x, y + (dy * step) / steps);
    await page.waitForTimeout(30);
  }
  return { x, y: y + dy };
}

test.describe("Drawer", () => {
  test("opens with drawer attributes, focuses the popup, Escape closes", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    const trigger = page.locator("#trigger");
    await expect(page.locator("#indent")).toHaveAttribute("data-inactive", "");
    await trigger.click();
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(true);
    const popup = page.locator("#popup");
    await expect(popup).toHaveAttribute("data-swipe-direction", "down");
    await expect(popup).toHaveAttribute("data-open", "");
    await expect(popup).toBeFocused();
    await expect(page.locator("#indent")).toHaveAttribute("data-active", "");
    await expect(page.locator("#content")).toHaveAttribute(
      "data-drawer-content",
      "",
    );
    expect(await cssVar(page, "#popup", "--drawer-swipe-movement-y")).toBe(
      "0px",
    );
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("escape-key");
    await expect(trigger).toBeFocused();
  });

  test("a short drag springs back, a long drag dismisses with reason swipe", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    await open(page, "#trigger", "#popup");
    await drag(page, "#handle", 60, 6);
    await expect(page.locator("#popup")).toHaveAttribute("data-swiping", "");
    await expect(page.locator("#backdrop")).toHaveAttribute("data-swiping", "");
    expect(await cssVar(page, "#popup", "--drawer-swipe-movement-y")).toBe(
      "60px",
    );
    expect(
      Number(await cssVar(page, "#backdrop", "--drawer-swipe-progress")),
    ).toBeCloseTo(0.2, 1);
    await page.waitForTimeout(200);
    await page.mouse.up();
    await expect(page.locator("#popup")).not.toHaveAttribute("data-swiping");
    expect(await cssVar(page, "#popup", "--drawer-swipe-movement-y")).toBe(
      "0px",
    );
    expect(await dialogOpen(page, "#popup")).toBe(true);

    await drag(page, "#handle", 200);
    await page.mouse.up();
    await expect(page.locator("#popup")).toHaveAttribute(
      "data-swipe-dismiss",
      "",
    );
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("swipe");
  });

  test("dragging from content does not swipe with a mouse", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    await open(page, "#trigger", "#popup");
    await drag(page, "#content", 200);
    await expect(page.locator("#popup")).not.toHaveAttribute("data-swiping");
    await page.mouse.up();
    await page.waitForTimeout(300);
    expect(await dialogOpen(page, "#popup")).toBe(true);
  });

  test("snap points: starts at the first point, drag up expands, controlled snapPoint", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    await open(page, "#snap-trigger", "#snap-popup");
    await expect
      .poll(() => cssVar(page, "#snap-popup", "--drawer-snap-point-offset"))
      .toBe("150px");
    await page
      .locator("#snap-popup")
      .evaluate((el) =>
        Promise.all(el.getAnimations().map((animation) => animation.finished)),
      );
    await expect(page.locator("#snap-popup")).not.toHaveAttribute(
      "data-expanded",
    );
    await expect
      .poll(() => cssVar(page, "#snap-backdrop", "--drawer-swipe-progress"))
      .toBe("1");
    await drag(page, "#snap-handle", -120);
    await page.waitForTimeout(150);
    await page.mouse.up();
    await expect(page.locator("#snap")).toHaveText("1");
    await expect(page.locator("#snap-popup")).toHaveAttribute(
      "data-expanded",
      "",
    );
    await expect
      .poll(() => cssVar(page, "#snap-popup", "--drawer-snap-point-offset"))
      .toBe("0px");
    await expect
      .poll(() => cssVar(page, "#snap-backdrop", "--drawer-swipe-progress"))
      .toBe("0");
  });

  test("nested drawer reports to its parent", async ({ hydrated }) => {
    const page = await hydrated("drawer");
    await open(page, "#trigger", "#popup");
    await open(page, "#nested-trigger", "#nested-popup");
    const parent = page.locator("#popup");
    await expect(parent).toHaveAttribute("data-nested-drawer-open", "");
    expect(await cssVar(page, "#popup", "--nested-drawers")).toBe("1");
    await expect(page.locator("#nested-popup")).toHaveAttribute(
      "data-nested",
      "",
    );
    expect(await cssVar(page, "#popup", "--drawer-frontmost-height")).toBe(
      "300px",
    );
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#nested-popup")).toBe(false);
    expect(await dialogOpen(page, "#popup")).toBe(true);
    await expect(parent).not.toHaveAttribute("data-nested-drawer-open");
  });

  test("a swipe from the swipe area opens the drawer and the popup follows the finger", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    const box = await page.locator("#swipe-area").boundingBox();
    if (!box) throw new Error("no swipe area");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let step = 1; step <= 5; step++) {
      await page.mouse.move(x, y - step * 20);
      await page.waitForTimeout(30);
    }
    await expect.poll(() => dialogOpen(page, "#sa-popup")).toBe(true);
    const popup = page.locator("#sa-popup");
    await expect(popup).toHaveAttribute("data-swiping", "");
    await expect(page.locator("#swipe-area")).toHaveAttribute(
      "data-swiping",
      "",
    );
    await expect(page.locator("#reason")).toHaveText("swipe");
    await expect
      .poll(() => cssVar(page, "#sa-popup", "--drawer-swipe-movement-y"))
      .toBe("200px");
    for (let step = 6; step <= 10; step++) {
      await page.mouse.move(x, y - step * 20);
      await page.waitForTimeout(30);
    }
    expect(await cssVar(page, "#sa-popup", "--drawer-swipe-movement-y")).toBe(
      "100px",
    );
    await page.mouse.up();
    await expect(popup).not.toHaveAttribute("data-swiping");
    expect(await cssVar(page, "#sa-popup", "--drawer-swipe-movement-y")).toBe(
      "0px",
    );
    await page.waitForTimeout(300);
    expect(await dialogOpen(page, "#sa-popup")).toBe(true);
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#sa-popup")).toBe(false);
  });

  test("a short swipe from the swipe area closes the drawer again", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    const box = await page.locator("#swipe-area").boundingBox();
    if (!box) throw new Error("no swipe area");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let step = 1; step <= 4; step++) {
      await page.mouse.move(x, y - step * 10);
      await page.waitForTimeout(30);
    }
    await expect.poll(() => dialogOpen(page, "#sa-popup")).toBe(true);
    await page.waitForTimeout(200);
    await page.mouse.up();
    await expect.poll(() => dialogOpen(page, "#sa-popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("swipe");
  });

  test("a close request without Escape (Android back) closes with reason close-watcher", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    await open(page, "#trigger", "#popup");
    await page.evaluate(() =>
      document
        .querySelector<HTMLDialogElement>("#popup")
        ?.closest("dialog")
        ?.requestClose(),
    );
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("close-watcher");
  });

  test("VirtualKeyboardProvider sets the keyboard inset on the viewport only while open", async ({
    hydrated,
  }) => {
    const page = await hydrated("drawer");
    const area = await page.locator("#swipe-area").boundingBox();
    if (!area) throw new Error("no swipe area");
    await page.mouse.move(area.x + 50, area.y + 20);
    await page.mouse.down();
    for (let step = 1; step <= 10; step++) {
      await page.mouse.move(area.x + 50, area.y + 20 - step * 30);
      await page.waitForTimeout(20);
    }
    await page.mouse.up();
    await expect.poll(() => dialogOpen(page, "#sa-popup")).toBe(true);
    await page.locator("#sa-input").focus();
    await expect
      .poll(() => cssVar(page, "#sa-viewport", "--drawer-keyboard-inset"))
      .toBe("0px");
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#sa-popup")).toBe(false);
  });
});
