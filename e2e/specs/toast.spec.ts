import { expect, test } from "./fixture";

test.describe("Toast", () => {
  test("adds a toast with ARIA, CSS variables and data attributes, then times out", async ({
    fixture,
  }) => {
    const page = await fixture("toast");
    const viewport = page.locator("#viewport");
    await expect(viewport).toHaveAttribute("role", "region");
    await expect(viewport).toHaveAttribute("aria-live", "polite");
    await expect(viewport).toHaveAttribute("aria-label", "Notifications");
    await page.locator("#add").click();
    const toast = page.locator(".toast");
    await expect(toast).toHaveCount(1);
    await expect(toast).toHaveAttribute("role", "dialog");
    await expect(toast).toHaveAttribute("aria-modal", "false");
    const titleId = await page.locator(".title").getAttribute("id");
    await expect(toast).toHaveAttribute("aria-labelledby", titleId ?? "");
    await expect(page.locator(".title")).toHaveText("Saved");
    await expect(page.locator(".description")).toHaveText(
      "Your file was saved",
    );
    await expect(page.locator(".action")).toHaveText("Undo");
    await expect(toast).not.toHaveAttribute("data-starting-style");
    expect(
      await toast.evaluate((el) => el.style.getPropertyValue("--toast-index")),
    ).toBe("0");
    expect(
      await toast.evaluate((el) => el.style.getPropertyValue("--toast-height")),
    ).toMatch(/px$/);
    expect(
      await viewport.evaluate((el) =>
        el.style.getPropertyValue("--toast-frontmost-height"),
      ),
    ).toMatch(/px$/);
    await page.mouse.move(5, 5);
    await expect(toast).toHaveCount(0, { timeout: 4000 });
  });

  test("hover pauses timers and expands, limit marks older toasts", async ({
    fixture,
  }) => {
    const page = await fixture("toast");
    await page.locator("#add").click();
    await page.locator("#add-plain").click();
    await page.locator("#add-plain").click();
    const toasts = page.locator(".toast");
    await expect(toasts).toHaveCount(3);
    await expect(toasts.nth(2)).toHaveAttribute("data-limited", "");
    await expect(toasts.nth(1)).toHaveAttribute("data-type", "info");
    await expect(page.locator(".content").nth(1)).toHaveAttribute(
      "data-behind",
      "",
    );
    const box = (await toasts.nth(0).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator("#viewport")).toHaveAttribute(
      "data-expanded",
      "",
    );
    await expect(toasts.nth(0)).toHaveAttribute("data-expanded", "");
    await page.waitForTimeout(2000);
    await expect(page.locator(".title", { hasText: "Saved" })).toHaveCount(1);
    await page.locator("#close-all").click();
    await expect(toasts).toHaveCount(0);
  });

  test("action, close button and Escape close", async ({ fixture }) => {
    const page = await fixture("toast");
    await page.locator("#add").click();
    await page.locator(".action").click();
    await expect(page.locator(".toast")).toHaveCount(0);
    await page.locator("#add-plain").click();
    await page.locator(".toast").hover();
    await expect(page.locator(".close")).not.toHaveAttribute("aria-hidden");
    await page.locator(".close").click();
    await expect(page.locator(".toast")).toHaveCount(0);
    await page.locator("#add-plain").click();
    await page.locator(".toast").focus();
    await page.keyboard.press("Escape");
    await expect(page.locator(".toast")).toHaveCount(0);
  });

  test("F6 focuses the viewport and focus returns when the toast closes", async ({
    fixture,
  }) => {
    const page = await fixture("toast");
    await page.locator("#add-plain").click();
    await expect(page.locator(".toast")).toHaveCount(1);
    await page.locator("#add-plain").focus();
    await page.keyboard.press("F6");
    await expect(page.locator("#viewport")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(".toast")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(".toast")).toHaveCount(0);
    await expect(page.locator("#add-plain")).toBeFocused();
  });

  test("swipe right dismisses", async ({ fixture }) => {
    const page = await fixture("toast");
    await page.locator("#add-plain").click();
    const box = (await page.locator(".toast").boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 10);
    await page.mouse.down();
    for (const dx of [10, 30, 60, 100])
      await page.mouse.move(box.x + 20 + dx, box.y + 10);
    await expect(page.locator(".toast")).toHaveAttribute("data-swiping", "");
    await expect(page.locator(".toast")).toHaveAttribute(
      "data-swipe-direction",
      "right",
    );
    await page.mouse.up();
    await expect(page.locator(".toast")).toHaveCount(0);
  });

  test("high priority, promise updates and anchored toasts", async ({
    fixture,
  }) => {
    const page = await fixture("toast");
    await page.locator("#add-high").click();
    await expect(page.locator(".toast")).toHaveAttribute("role", "alertdialog");
    await expect(page.locator(".toast")).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("[role=alert]")).toContainText("Urgent");
    await page.locator("#close-all").click();
    await page.locator("#promise").click();
    await expect(page.locator(".toast")).toHaveAttribute(
      "data-type",
      "loading",
    );
    await expect(page.locator(".description")).toHaveText("Loading");
    await expect(page.locator(".toast")).toHaveAttribute(
      "data-type",
      "success",
    );
    await expect(page.locator(".title")).toHaveText("Done ok");
    await page.locator("#anchor").click();
    const positioner = page.locator(".positioner");
    await expect(positioner).toHaveAttribute("data-side", "top");
    expect(await positioner.evaluate((el) => el.matches(":popover-open"))).toBe(
      true,
    );
    const anchorBox = (await page.locator("#anchor").boundingBox())!;
    const box = (await positioner.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(anchorBox.y);
    await expect(page.locator(".arrow")).toHaveAttribute("aria-hidden", "true");
    await expect
      .poll(() =>
        positioner.evaluate((el) =>
          el.style.getPropertyValue("--anchor-width"),
        ),
      )
      .not.toBe("");
    const vars = await positioner.evaluate((el) => {
      const style = getComputedStyle(el);
      return Object.fromEntries(
        [
          "--anchor-width",
          "--anchor-height",
          "--available-width",
          "--available-height",
          "--transform-origin",
        ].map((name) => [name, style.getPropertyValue(name).trim()]),
      );
    });
    expect(parseFloat(vars["--anchor-width"]!)).toBeCloseTo(anchorBox.width, 0);
    expect(parseFloat(vars["--anchor-height"]!)).toBeCloseTo(
      anchorBox.height,
      0,
    );
    // The space above the anchor, less sideOffset 4 and the default collisionPadding 5.
    expect(parseFloat(vars["--available-height"]!)).toBeCloseTo(
      anchorBox.y - 9,
      0,
    );
    expect(vars["--available-width"]).toMatch(/^\d+(\.\d+)?px$/);
    // Above the anchor the toast grows from the anchor's edge, sideOffset below its own.
    const origin = vars["--transform-origin"]!.split(" ").map(parseFloat);
    expect(origin[1]).toBeCloseTo(box.height + 4, 0);
  });

  test("anchored toast flips with collisionPadding, reports the side and stays attached to its anchor", async ({
    fixture,
  }) => {
    const page = await fixture("toast");
    await page.locator("#anchor").click();
    const first = page.locator(".positioner").first();
    await expect(first).toHaveAttribute("data-side", "top");
    await expect(first.locator(".arrow")).toHaveAttribute("data-side", "top");
    await expect(first.locator(".arrow")).not.toHaveAttribute(
      "data-uncentered",
    );
    await page.locator("#anchor-edge").click();
    const edge = page.locator(".positioner", { hasText: "Edge toast" });
    // Room above the anchor is 100px, less than the toast plus 90px padding.
    await expect(edge).toHaveAttribute("data-side", "bottom");
    await expect(edge).toHaveAttribute("data-align", "center");
    const anchorBox = (await page.locator("#anchor-edge").boundingBox())!;
    const box = (await edge.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(anchorBox.y + anchorBox.height);
    const arrow = edge.locator(".arrow");
    await expect(arrow).toHaveAttribute("data-side", "bottom");
    // Like Floating UI's limitShift, a padding this large stops the shift so the toast stays on its anchor.
    await expect(arrow).not.toHaveAttribute("data-uncentered");
    const arrowBox = (await arrow.boundingBox())!;
    expect(arrowBox.x + arrowBox.width / 2).toBeCloseTo(
      anchorBox.x + anchorBox.width / 2,
      0,
    );
    expect(box.x).toBeLessThan(0);
    expect(arrowBox.y + arrowBox.height).toBeCloseTo(box.y, 0);
    await expect(edge).not.toHaveAttribute("data-anchor-hidden");
  });
});
