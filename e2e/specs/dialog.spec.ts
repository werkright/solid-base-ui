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
  page.evaluate(
    (selector) =>
      document.querySelector(selector)?.closest("dialog")?.open ?? false,
    popup,
  );

test.describe("Dialog", () => {
  test("server renders the trigger only, the dialog mounts into the body when open", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    const trigger = page.locator("#trigger");
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).not.toHaveAttribute("commandfor");
    await expect(page.locator("#portal")).toHaveCount(0);
    await expect(page.locator("#popup")).toHaveCount(0);
    await trigger.click();
    const portal = page.locator("#portal");
    await expect.poll(() => dialogOpen(page, "#popup")).toBe(true);
    expect(await portal.evaluate((el) => el.tagName)).toBe("DIALOG");
    expect(
      await portal.evaluate((el) => el.parentElement === document.body),
    ).toBe(true);
    await expect(portal).toHaveAttribute("data-base-ui-portal", "");
    await page.keyboard.press("Escape");
    await expect(page.locator("#portal")).toHaveCount(0);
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
    await expect(popup).toHaveCount(0);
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

  test("a dialog inside a form is portaled out, so its submit button does not submit the form", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.evaluate(() => Reflect.set(window, "__marker", 1));
    await page.locator("#form-trigger").click();
    await expect.poll(() => dialogOpen(page, "#form-popup")).toBe(true);
    expect(
      await page
        .locator("#save")
        .evaluate((el) => document.querySelector("#form")?.contains(el)),
    ).toBe(false);
    await page.locator("#save").click();
    await page.waitForTimeout(200);
    await expect(page.locator("#submits")).toHaveText("0");
    expect(await page.evaluate(() => Reflect.get(window, "__marker"))).toBe(1);
    expect(await dialogOpen(page, "#form-popup")).toBe(true);
  });

  test("a menu inside a modal dialog mounts inside it and stays interactive", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#form-trigger").click();
    await expect.poll(() => dialogOpen(page, "#form-popup")).toBe(true);
    await page.locator("#menu-trigger").click();
    const menu = page.locator("#menu");
    await expect(menu).toHaveAttribute("data-open", "");
    expect(
      await menu.evaluate((el) =>
        document.querySelector("#form-portal")?.contains(el),
      ),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(menu).not.toHaveAttribute("data-open");
    expect(await dialogOpen(page, "#form-popup")).toBe(true);
    await expect(page.locator("#menu-trigger")).toBeFocused();
    await page.locator("#menu-trigger").click();
    await page.locator("#menu-copy").click();
    await expect(page.locator("#picked")).toHaveText("copy");
    await page.waitForTimeout(200);
    expect(await dialogOpen(page, "#form-popup")).toBe(true);
    await page.locator("#menu-trigger").click();
    await expect(menu).toHaveAttribute("data-open", "");
    await page.mouse.click(5, 5);
    await expect(menu).not.toHaveAttribute("data-open");
    expect(await dialogOpen(page, "#form-popup")).toBe(true);
    await page.mouse.click(5, 5);
    await expect.poll(() => dialogOpen(page, "#form-popup")).toBe(false);
  });

  test("keepMounted keeps the closed dialog in its container", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    const portal = page.locator("#km-portal");
    expect(await portal.evaluate((el) => el.parentElement?.id)).toBe(
      "container",
    );
    await expect(page.locator("#km-popup")).toHaveAttribute("data-closed", "");
    expect(await dialogOpen(page, "#km-popup")).toBe(false);
    await page.locator("#km-trigger").click();
    await expect.poll(() => dialogOpen(page, "#km-popup")).toBe(true);
    await expect(page.locator("#km-popup")).toHaveAttribute("data-open", "");
    await page.locator("#km-close").click();
    await expect.poll(() => dialogOpen(page, "#km-popup")).toBe(false);
    await expect(page.locator("#km-popup")).toHaveAttribute("data-closed", "");
    await expect(portal).toHaveCount(1);
  });

  test("closing within two frames of opening still runs the exit and unmounts", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    const seen = page.evaluate(
      () =>
        new Promise<string[]>((resolve) => {
          const states: string[] = [];
          const observer = new MutationObserver(() => {
            const popup = document.querySelector("#quick-popup");
            if (popup?.hasAttribute("data-ending-style")) states.push("ending");
            if (states.length) {
              observer.disconnect();
              resolve(states);
            }
          });
          observer.observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
          });
        }),
    );
    await page.locator("#quick-toggle").click();
    expect(await seen).toEqual(["ending"]);
    await expect(page.locator("#quick-portal")).toHaveCount(0);
    await expect(page.locator("#quick-log")).toHaveText(/false$/);
  });

  test("reopening mid exit cancels the exit and keeps the dialog open", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#trigger").click();
    await expect(page.locator("#complete")).toHaveText("true");
    await page.evaluate(() => {
      document.querySelector<HTMLElement>("#close")?.click();
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("#trigger")?.click(),
      );
    });
    await page.waitForTimeout(400);
    const popup = page.locator("#popup");
    expect(await dialogOpen(page, "#popup")).toBe(true);
    await expect(popup).toHaveAttribute("data-open", "");
    await expect(popup).not.toHaveAttribute("data-ending-style");
    await expect(popup).not.toHaveAttribute("data-starting-style");
    await expect(page.locator("#complete")).toHaveText("true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#popup")).toHaveCount(0);
  });

  test("non modal: Escape closes through the dialog close request", async ({
    hydrated,
  }) => {
    const page = await hydrated("dialog");
    await page.locator("#nm-trigger").click();
    await expect.poll(() => dialogOpen(page, "#nm-popup")).toBe(true);
    await page.locator("#nm-button").focus();
    await page.keyboard.press("Escape");
    await expect.poll(() => dialogOpen(page, "#nm-popup")).toBe(false);
    await expect(page.locator("#reason")).toHaveText("escape-key");
  });
});
