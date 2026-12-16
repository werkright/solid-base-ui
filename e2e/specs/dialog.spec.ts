import type { Page } from "@playwright/test";
import { expect, test as base } from "./fixture";

/** Title ids reach the popup from a client effect, so their presence means hydrated. */
const test = base.extend<{ hydrated: (name: string) => Promise<Page> }>({
  hydrated: async ({ fixture }, use) => {
    await use(async (name) => {
      const page = await fixture(name);
      await page.waitForFunction(() =>
        document.querySelector("[aria-labelledby][data-closed]"),
      );
      return page;
    });
  },
});

const dialogOpen = (page: Page, popup: string) =>
  page.locator(popup).evaluate((el) => el.closest("dialog")?.open ?? false);

test.describe("Dialog", () => {
  test("server renders a closed dialog wired to its trigger", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    const trigger = page.locator("#trigger");
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveAttribute("commandfor", /.+/);
    await expect(trigger).toHaveAttribute("command", "show-modal");
    const portal = page.locator("#portal");
    expect(await portal.evaluate((el) => el.tagName)).toBe("DIALOG");
    await expect(portal).toHaveAttribute("data-base-ui-portal", "");
    await expect(page.locator("#popup")).toHaveAttribute("data-closed", "");
    expect(await dialogOpen(page, "#popup")).toBe(false);
  });

  test("opens modally, labels the popup, moves focus, locks scroll, Escape closes and returns focus", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    const trigger = page.locator("#trigger");
    const popup = page.locator("#popup");
    await trigger.click();
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(true);
    expect(
      await page.locator("#portal").evaluate((el) => el.matches(":modal")),
    ).toBe(true);
    await expect(popup).toHaveAttribute("role", "dialog");
    await expect(popup).toHaveAttribute("data-open", "");
    await expect(popup).toHaveAttribute("aria-modal", "true");
    await expect(popup).toHaveAttribute("aria-labelledby", "title");
    await expect(popup).toHaveAttribute("aria-describedby", /.+/);
    await expect(page.locator("#backdrop")).toHaveAttribute("data-open", "");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAttribute("data-popup-open", "");
    await expect(trigger).toHaveAttribute("aria-controls", /.+-popup$/);
    await expect(page.locator("#name")).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("hidden");
    await expect(page.locator("#complete")).toHaveText("true");
    await page.keyboard.press("Escape");
    await expect(popup).toHaveAttribute("data-closed", "");
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("escape-key");
    await expect(page.locator("#complete")).toHaveText("false");
    await expect(trigger).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("");
  });

  test("waits for the exit transition before closing the dialog element", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#trigger").click();
    await expect(page.locator("#complete")).toHaveText("true");
    await page.locator("#close").click();
    await expect(page.locator("#popup")).toHaveAttribute(
      "data-ending-style",
      "",
    );
    expect(await dialogOpen(page, "#popup")).toBe(true);
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("close-press");
  });

  test("backdrop press closes, Tab stays inside the popup", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#trigger").click();
    await expect(page.locator("#name")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#nested-trigger")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#close")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#name")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#close")).toBeFocused();
    await page.mouse.click(5, 5);
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("outside-press");
  });

  test("nested dialog sets nesting attributes and Escape closes only the top one", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#trigger").click();
    await page.locator("#nested-trigger").click();
    await expect.poll(() => dialogOpen(page, "#nested-popup")).toBe(true);
    const parent = page.locator("#popup");
    await expect(parent).toHaveAttribute("data-nested-dialog-open", "");
    expect(
      await parent.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--nested-dialogs"),
      ),
    ).toBe("1");
    await expect(page.locator("#nested-popup")).toHaveAttribute(
      "data-nested",
      "",
    );
    await expect(page.locator("#nested-close")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#nested-popup")).toBe(false);
    expect(await dialogOpen(page, "#popup")).toBe(true);
    await expect(parent).not.toHaveAttribute("data-nested-dialog-open");
    await expect(page.locator("#nested-trigger")).toBeFocused();
  });

  test("controlled: onOpenChange can cancel a close", async ({ hydrated }) => {
    const page = await hydrated("dialog");
    await page.locator("#veto").check();
    await page.locator("#controlled-trigger").click();
    await expect.poll(() => dialogOpen(page, "#controlled-popup")).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator("#reason")).toHaveText("escape-key");
    await page.waitForTimeout(300);
    expect(await dialogOpen(page, "#controlled-popup")).toBe(true);
    await expect(page.locator("#controlled-popup")).toHaveAttribute(
      "data-open",
      "",
    );
    await page.locator("#controlled-close").click();
    await expect(page.locator("#reason")).toHaveText("close-press");
    await page.waitForTimeout(300);
    expect(await dialogOpen(page, "#controlled-popup")).toBe(true);
    await page.evaluate(() =>
      document.querySelector<HTMLInputElement>("#veto")?.click(),
    );
    await page.locator("#controlled-close").click();
    await expect.poll(() => dialogOpen(page, "#controlled-popup")).toBe(false);
  });

  test("non modal: no scroll lock, the page stays usable, outside press closes", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#nm-trigger").click();
    await expect.poll(() => dialogOpen(page, "#nm-popup")).toBe(true);
    await expect(page.locator("#nm-popup")).not.toHaveAttribute("aria-modal");
    expect(
      await page.evaluate(() => document.documentElement.style.overflow),
    ).toBe("");
    await page.locator("#outside").click();
    await expect.poll(() => dialogOpen(page, "#nm-popup")).toBe(false);
  });

  test("detached triggers with a handle pass their payload", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#h2").click();
    await expect.poll(() => dialogOpen(page, "#handle-popup")).toBe(true);
    await expect(page.locator("#payload")).toHaveText("two");
    await expect(page.locator("#h2")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#h1")).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#handle-popup")).toBe(false);
    await expect(page.locator("#h2")).toBeFocused();
    await page.locator("#h1").click();
    await expect(page.locator("#payload")).toHaveText("one");
  });
});
