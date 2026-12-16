import { expect, test } from "./fixture";

test.describe("Progress and Meter", () => {
  test("progress ARIA, status data attributes and indicator width", async ({
    fixture,
  }) => {
    const page = await fixture("progress");
    const root = page.locator("#progress");
    await expect(root).toHaveAttribute("role", "progressbar");
    await expect(root).toHaveAttribute("aria-labelledby", "progress-label");
    await expect(root).toHaveAttribute("aria-valuemin", "0");
    await expect(root).toHaveAttribute("aria-valuemax", "100");
    await expect(root).toHaveAttribute("aria-valuenow", "40");
    await expect(root).toHaveAttribute("aria-valuetext", "40%");
    await expect(root).toHaveAttribute("data-progressing", "");
    await expect(page.locator("#progress-indicator")).toHaveAttribute(
      "data-progressing",
      "",
    );
    await expect(page.locator("#progress-label")).toHaveAttribute(
      "role",
      "presentation",
    );
    await expect(page.locator("#progress-value")).toHaveText("40%");
    await expect(page.locator("#progress-value")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.locator("#progress-custom")).toHaveText("40% of 40");
    expect(
      await page
        .locator("#progress-indicator")
        .evaluate((el) => el.style.width),
    ).toBe("40%");
    await page.locator("#null").click();
    await expect(root).toHaveAttribute("data-indeterminate", "");
    await expect(root).not.toHaveAttribute("aria-valuenow");
    await expect(root).toHaveAttribute(
      "aria-valuetext",
      "indeterminate progress",
    );
    await expect(page.locator("#progress-value")).toHaveText("");
    await expect(page.locator("#progress-custom")).toHaveText(
      "indeterminate of null",
    );
    expect(
      await page
        .locator("#progress-indicator")
        .evaluate((el) => el.style.width),
    ).toBe("");
    await page.locator("#full").click();
    await expect(root).toHaveAttribute("data-complete", "");
    await expect(page.locator("#progress-track")).toHaveAttribute(
      "data-complete",
      "",
    );
    await expect(page.locator("#progress-value")).toHaveText("100%");
    await page.locator("#half").click();
    await expect(root).toHaveAttribute("data-progressing", "");
    await expect(root).not.toHaveAttribute("data-complete");
  });

  test("progress with a range, locale and format", async ({ fixture }) => {
    const page = await fixture("progress");
    const root = page.locator("#progress-range");
    await expect(root).toHaveAttribute("aria-valuenow", "15");
    await expect(page.locator("#progress-range-value")).toHaveText("15,00 €");
    await expect(root).toHaveAttribute("aria-valuetext", /^15,00\s€ paid$/);
  });

  test("meter ARIA, clamping and value", async ({ fixture }) => {
    const page = await fixture("progress");
    const root = page.locator("#meter");
    await expect(root).toHaveAttribute("role", "meter");
    await expect(root).toHaveAttribute("aria-labelledby", "meter-label");
    await expect(root).toHaveAttribute("aria-valuenow", "24");
    await expect(root).toHaveAttribute("aria-valuetext", "24%");
    await expect(page.locator("#meter-value")).toHaveText("24%");
    expect(
      await page.locator("#meter-indicator").evaluate((el) => el.style.width),
    ).toBe("24%");
    const over = page.locator("#meter-over");
    await expect(over).toHaveAttribute("aria-valuenow", "120");
    await expect(page.locator("#meter-over-value")).toHaveText("120 kB (140)");
    expect(
      await page
        .locator("#meter-over-indicator")
        .evaluate((el) => el.style.width),
    ).toBe("100%");
  });
});
