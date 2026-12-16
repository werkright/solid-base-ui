import { expect, test } from "./fixture";

test.describe("Slider", () => {
  test("renders ARIA, data attributes and positions on the server", async ({
    fixture,
  }) => {
    const page = await fixture("slider");
    const root = page.locator("#single");
    await expect(root).toHaveAttribute("role", "group");
    await expect(root).toHaveAttribute("aria-labelledby", "single-label");
    await expect(root).toHaveAttribute("data-orientation", "horizontal");
    const input = page.locator("#single-thumb input");
    await expect(input).toHaveAttribute("type", "range");
    await expect(input).toHaveAttribute("aria-valuenow", "30");
    await expect(input).toHaveAttribute("aria-labelledby", "single-label");
    await expect(input).toHaveAttribute("aria-orientation", "horizontal");
    await expect(page.locator("#single-value")).toHaveText("30");
    await expect(page.locator("#single-thumb")).toHaveAttribute(
      "data-index",
      "0",
    );
    expect(
      await page.locator("#single-indicator").evaluate((el) => el.style.width),
    ).toBe("30%");
    expect(
      await page
        .locator("#single-thumb")
        .evaluate((el) => el.style.insetInlineStart),
    ).toBe("30%");
    await expect(page.locator("#single-value")).toHaveAttribute(
      "for",
      (await input.getAttribute("id")) ?? "",
    );
  });

  test("keyboard steps, large steps, Home and End", async ({ fixture }) => {
    const page = await fixture("slider");
    const input = page.locator("#single-thumb input");
    await page.locator("#single-thumb").click();
    await expect(input).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(input).toHaveAttribute("aria-valuenow", "31");
    await expect(page.locator("#log")).toHaveText("31 keyboard 0");
    await expect(page.locator("#committed")).toHaveText("31 keyboard");
    await page.keyboard.press("PageUp");
    await expect(input).toHaveAttribute("aria-valuenow", "41");
    await page.keyboard.press("Shift+ArrowLeft");
    await expect(input).toHaveAttribute("aria-valuenow", "31");
    await page.keyboard.press("ArrowDown");
    await expect(input).toHaveAttribute("aria-valuenow", "30");
    await page.keyboard.press("End");
    await expect(input).toHaveAttribute("aria-valuenow", "100");
    await page.keyboard.press("ArrowUp");
    await expect(input).toHaveAttribute("aria-valuenow", "100");
    await page.keyboard.press("Home");
    await expect(input).toHaveAttribute("aria-valuenow", "0");
    await expect(page.locator("#single-value")).toHaveText("0");
  });

  test("track press and drag with pointer capture", async ({ fixture }) => {
    const page = await fixture("slider");
    const box = (await page.locator("#single-control").boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.click(box.x + box.width * 0.75, y);
    await expect(page.locator("#single-thumb input")).toHaveAttribute(
      "aria-valuenow",
      "75",
    );
    await expect(page.locator("#log")).toHaveText("75 track-press 0");
    await expect(page.locator("#single-thumb input")).toBeFocused();
    const thumb = (await page.locator("#single-thumb").boundingBox())!;
    await page.mouse.move(
      thumb.x + thumb.width / 2,
      thumb.y + thumb.height / 2,
    );
    await page.mouse.down();
    for (const ratio of [0.6, 0.5, 0.4, 0.3])
      await page.mouse.move(box.x + box.width * ratio, thumb.y + 40);
    await expect(page.locator("#single")).toHaveAttribute("data-dragging", "");
    await expect(page.locator("#single-thumb input")).toHaveAttribute(
      "aria-valuenow",
      "30",
    );
    await page.mouse.move(box.x - 20, thumb.y);
    await page.mouse.up();
    await expect(page.locator("#single")).not.toHaveAttribute("data-dragging");
    await expect(page.locator("#single-thumb input")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    await expect(page.locator("#committed")).toHaveText("0 drag");
  });

  test("range thumbs keep their distance, push on drag and format values", async ({
    fixture,
  }) => {
    const page = await fixture("slider");
    const thumbs = page.locator(".range-thumb input");
    await expect(thumbs.nth(0)).toHaveAttribute("aria-label", "Minimum");
    await expect(thumbs.nth(0)).toHaveAttribute(
      "aria-valuetext",
      "20% start range",
    );
    await expect(thumbs.nth(1)).toHaveAttribute(
      "aria-valuetext",
      "60% end range",
    );
    await expect(page.locator("#range-value")).toHaveText("20% – 60%");
    const box = (await page.locator("#range-control").boundingBox())!;
    const y = box.y + box.height / 2;
    const first = (await page.locator(".range-thumb").nth(1).boundingBox())!;
    await page.mouse.move(first.x + first.width / 2, y);
    await page.mouse.down();
    for (const ratio of [0.7, 0.8, 0.9])
      await page.mouse.move(box.x + box.width * ratio, y);
    await page.mouse.up();
    await expect(thumbs.nth(1)).toHaveAttribute("aria-valuenow", "90");
    const low = (await page.locator(".range-thumb").nth(0).boundingBox())!;
    await page.mouse.move(low.x + low.width / 2, y);
    await page.mouse.down();
    for (const ratio of [0.5, 0.95, 1.05])
      await page.mouse.move(box.x + box.width * ratio, y);
    await page.mouse.up();
    await expect(thumbs.nth(0)).toHaveAttribute("aria-valuenow", "95");
    await expect(thumbs.nth(1)).toHaveAttribute("aria-valuenow", "100");
    await thumbs.nth(1).focus();
    await page.keyboard.press("Home");
    await expect(thumbs.nth(1)).toHaveAttribute("aria-valuenow", "100");
    await thumbs.nth(0).focus();
    await page.keyboard.press("Home");
    await thumbs.nth(1).focus();
    await page.keyboard.press("PageDown");
    await expect(thumbs.nth(1)).toHaveAttribute("aria-valuenow", "90");
    await thumbs.nth(0).focus();
    await page.keyboard.press("End");
    await expect(thumbs.nth(0)).toHaveAttribute("aria-valuenow", "85");
    await page.keyboard.press("ArrowRight");
    await expect(thumbs.nth(0)).toHaveAttribute("aria-valuenow", "85");
    await thumbs.nth(1).focus();
    await page.keyboard.press("Home");
    await expect(thumbs.nth(1)).toHaveAttribute("aria-valuenow", "90");
    const indicator = page.locator("#range-indicator");
    expect(await indicator.evaluate((el) => el.style.insetInlineStart)).toBe(
      "85%",
    );
    expect(await indicator.evaluate((el) => el.style.width)).toBe("5%");
  });

  test("controlled value and canceled changes", async ({ fixture }) => {
    const page = await fixture("slider");
    const input = page.locator("#controlled-thumb input");
    await input.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#controlled-value")).toHaveText("41");
    await expect(input).toHaveAttribute("aria-valuenow", "41");
    await page.keyboard.press("End");
    await expect(input).toHaveAttribute("aria-valuenow", "41");
    await expect(page.locator("#controlled-value")).toHaveText("41");
  });

  test("vertical, RTL, edge alignment and disabled", async ({ fixture }) => {
    const page = await fixture("slider");
    const vertical = page.locator("#vertical-thumb input");
    await expect(vertical).toHaveAttribute("aria-orientation", "vertical");
    await vertical.focus();
    await page.keyboard.press("ArrowUp");
    await expect(vertical).toHaveAttribute("aria-valuenow", "51");
    const box = (await page.locator("#vertical-control").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.1);
    await expect(vertical).toHaveAttribute("aria-valuenow", "90");
    const rtl = page.locator("#rtl-thumb input");
    await rtl.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(rtl).toHaveAttribute("aria-valuenow", "51");
    const rtlBox = (await page.locator("#rtl-control").boundingBox())!;
    await page.mouse.click(
      rtlBox.x + rtlBox.width * 0.25,
      rtlBox.y + rtlBox.height / 2,
    );
    await expect(rtl).toHaveAttribute("aria-valuenow", "75");
    const edge = (await page.locator("#edge-control").boundingBox())!;
    const edgeThumb = (await page.locator("#edge-thumb").boundingBox())!;
    expect(Math.round(edgeThumb.x)).toBe(Math.round(edge.x));
    await page.locator("#edge-thumb input").focus();
    await page.keyboard.press("End");
    const endThumb = (await page.locator("#edge-thumb").boundingBox())!;
    expect(Math.round(endThumb.x + endThumb.width)).toBe(
      Math.round(edge.x + edge.width),
    );
    await expect(page.locator("#disabled")).toHaveAttribute(
      "data-disabled",
      "",
    );
    await expect(page.locator("#disabled-thumb input")).toBeDisabled();
  });

  test("Field label, control id and form submission", async ({ fixture }) => {
    const page = await fixture("slider");
    const input = page.locator("#price-thumb input");
    await expect(page.locator("#price")).toHaveAttribute(
      "aria-labelledby",
      "price-label",
    );
    await expect(input).toHaveAttribute("name", "price");
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText("25");
  });

  test("Field dirty state after keyboard input", async ({ fixture }) => {
    const page = await fixture("slider");
    const input = page.locator("#price-thumb input");
    await input.focus();
    await expect(input).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#price")).toHaveAttribute("data-dirty", "");
    await page.locator("#submit").click();
    await expect(page.locator("#submitted")).toHaveText("26");
  });
});
