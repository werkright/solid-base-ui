import { expect, test } from "./fixture";

test.describe("ScrollArea", () => {
  test("overflow attributes, thumb size, CSS variables and native scrolling", async ({
    fixture,
  }) => {
    const page = await fixture("scroll-area");
    const root = page.locator("#both");
    const viewport = page.locator("#viewport");
    await expect(root).toHaveAttribute("role", "presentation");
    await expect(root).toHaveAttribute("data-has-overflow-y", "");
    await expect(root).toHaveAttribute("data-has-overflow-x", "");
    await expect(root).toHaveAttribute("data-overflow-y-end", "");
    await expect(root).not.toHaveAttribute("data-overflow-y-start");
    await expect(viewport).toHaveAttribute("tabindex", "0");
    await expect(viewport).toHaveCSS("scrollbar-width", "none");
    await expect(page.locator("#scrollbar-y")).toHaveAttribute(
      "data-orientation",
      "vertical",
    );
    await expect(page.locator("#scrollbar-y")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.locator("#corner")).toBeVisible();
    const thumb = page.locator("#thumb-y");
    await expect(thumb).toBeVisible();
    const height = await thumb.evaluate(
      (el) => el.getBoundingClientRect().height,
    );
    expect(height).toBeGreaterThan(16);
    expect(height).toBeLessThan(150);
    await expect(root).toHaveAttribute(
      "style",
      /--scroll-area-corner-width: 12px/,
    );

    await viewport.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await expect(root).toHaveAttribute("data-overflow-y-start", "");
    await expect(root).not.toHaveAttribute("data-overflow-y-end");
    await expect
      .poll(() =>
        viewport.evaluate((el) =>
          getComputedStyle(el).getPropertyValue(
            "--scroll-area-overflow-y-start",
          ),
        ),
      )
      .not.toBe("0px");
    const box = await page.locator("#scrollbar-y").boundingBox();
    const thumbBox = await thumb.boundingBox();
    expect(thumbBox!.y + thumbBox!.height).toBeCloseTo(
      box!.y + box!.height - 1,
      0,
    );
  });

  test("wheel scrolls and sets data-scrolling, thumb drag and track click scroll", async ({
    fixture,
  }) => {
    const page = await fixture("scroll-area");
    const root = page.locator("#both");
    const viewport = page.locator("#viewport");
    await viewport.hover();
    await expect(page.locator("#scrollbar-y")).toHaveAttribute(
      "data-hovering",
      "",
    );
    await page.mouse.wheel(0, 100);
    await expect(root).toHaveAttribute("data-scrolling", "");
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await expect(root).not.toHaveAttribute("data-scrolling", { timeout: 2000 });

    await viewport.evaluate((el) => (el.scrollTop = 0));
    const thumb = await page.locator("#thumb-y").boundingBox();
    await page.mouse.move(thumb!.x + 4, thumb!.y + 4);
    await page.mouse.down();
    await page.mouse.move(thumb!.x + 4, thumb!.y + 40, { steps: 4 });
    await expect(page.locator("#thumb-y")).toHaveAttribute(
      "data-scrolling",
      "",
    );
    await page.mouse.up();
    const dragged = await viewport.evaluate((el) => el.scrollTop);
    expect(dragged).toBeGreaterThan(50);

    const track = await page.locator("#scrollbar-y").boundingBox();
    await page.mouse.click(track!.x + 5, track!.y + track!.height - 5);
    await expect
      .poll(() =>
        viewport.evaluate(
          (el) => el.scrollHeight - el.clientHeight - el.scrollTop,
        ),
      )
      .toBeLessThan(2);
  });

  test("keyboard scrolling in the focused viewport, no scrollbar without overflow", async ({
    fixture,
  }) => {
    const page = await fixture("scroll-area");
    const viewport = page.locator("#viewport");
    await viewport.focus();
    await page.keyboard.press("PageDown");
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await expect(page.locator("#short-scrollbar")).toHaveCount(0);
    await expect(page.locator("#short-viewport")).toHaveAttribute(
      "tabindex",
      "-1",
    );
    await expect(page.locator("#short")).not.toHaveAttribute(
      "data-has-overflow-y",
    );
  });

  test("a changed overflowEdgeThreshold updates the edges without scrolling, programmatic scrolls are not marked scrolling", async ({
    fixture,
  }) => {
    const page = await fixture("scroll-area");
    const root = page.locator("#both");
    await expect(root).toHaveAttribute("data-overflow-y-end", "");
    await page.locator("#threshold").click();
    await expect(root).not.toHaveAttribute("data-overflow-y-end");
    await expect(root).not.toHaveAttribute("data-overflow-y-start");
    await page.locator("#viewport").evaluate((el) => (el.scrollTop = 200));
    await expect(root).toHaveAttribute("data-overflow-y-start", "");
    await expect(root).not.toHaveAttribute("data-scrolling");
    await page.waitForTimeout(200);
    await page.locator("#viewport").hover();
    await page.mouse.wheel(0, 100);
    await expect(root).toHaveAttribute("data-scrolling", "");
    await expect(root).not.toHaveAttribute("data-scrolling");
    await page.waitForTimeout(300);
    await page.locator("#viewport").evaluate((el) => (el.scrollTop = 0));
    await expect(root).not.toHaveAttribute("data-overflow-y-start");
    expect(await root.evaluate((el) => el.hasAttribute("data-scrolling"))).toBe(
      false,
    );
  });
});
