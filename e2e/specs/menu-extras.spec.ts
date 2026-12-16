import { expect, test } from "./fixture";

const isOpen = (page: import("@playwright/test").Page, popup: string) =>
  page
    .locator(popup)
    .evaluate(
      (el) => el.closest("[popover]")?.matches(":popover-open") ?? false,
    );

const left = (page: import("@playwright/test").Page, selector: string) =>
  page.locator(selector).evaluate((el) => el.getBoundingClientRect().left);

test.describe("Menu extras", () => {
  test("detached triggers share one menu through a handle with payloads", async ({
    fixture,
  }) => {
    const page = await fixture("menu-extras");
    await page.locator("#t-a").click();
    await expect.poll(() => isOpen(page, "#detached")).toBe(true);
    await expect(page.locator("#viewport [data-current] #payload")).toHaveText(
      "Alpha",
    );
    await expect(page.locator("#t-a")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#t-b")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(
      Math.abs((await left(page, "#detached")) - (await left(page, "#t-a"))),
    ).toBeLessThan(2);
    await page.locator("#t-b").click();
    await expect(page.locator("#viewport [data-current] #payload")).toHaveText(
      "Beta",
    );
    await expect(page.locator("#t-b")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#t-a")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(await isOpen(page, "#detached")).toBe(true);
    await expect
      .poll(async () =>
        Math.abs((await left(page, "#detached")) - (await left(page, "#t-b"))),
      )
      .toBeLessThan(2);
    await expect(page.locator("#viewport")).toHaveAttribute(
      "data-activation-direction",
      /right/,
    );
    await page.keyboard.press("Escape");
    await expect.poll(() => isOpen(page, "#detached")).toBe(false);
    await expect(page.locator("#t-b")).toBeFocused();
    await page.locator("#imperative-open").click();
    await expect.poll(() => isOpen(page, "#detached")).toBe(true);
    await expect(page.locator("#viewport [data-current] #payload")).toHaveText(
      "Beta",
    );
  });

  test("openOnHover opens after the delay and closes when the pointer leaves", async ({
    fixture,
  }) => {
    const page = await fixture("menu-extras");
    const trigger = page.locator("#hover-trigger");
    await trigger.hover();
    await expect.poll(() => isOpen(page, "#hover-menu")).toBe(true);
    await expect(trigger).not.toBeFocused();
    await page.getByRole("menuitem", { name: "Two" }).hover();
    await page.waitForTimeout(300);
    expect(await isOpen(page, "#hover-menu")).toBe(true);
    await page.mouse.move(700, 600);
    await expect.poll(() => isOpen(page, "#hover-menu")).toBe(false);
    await trigger.hover();
    await expect.poll(() => isOpen(page, "#hover-menu")).toBe(true);
    await trigger.click();
    await page.mouse.move(700, 600);
    await page.waitForTimeout(400);
    expect(await isOpen(page, "#hover-menu"), "click makes it stick").toBe(
      true,
    );
  });

  test("filter: input keeps focus, items filter, groups and Empty follow the query", async ({
    fixture,
  }) => {
    const page = await fixture("menu-extras");
    await page.locator("#filter-trigger").click();
    await expect.poll(() => isOpen(page, "#filter-menu")).toBe(true);
    const input = page.locator("#filter-input");
    await expect(input).toBeFocused();
    await expect(page.locator("#filter-menu")).toHaveAttribute(
      "role",
      "presentation",
    );
    await expect(page.locator("#filter-list")).toHaveAttribute("role", "menu");
    await expect(page.locator("#filter-clear")).toHaveCount(0);
    await input.pressSequentially("bil");
    await expect(page.getByRole("menuitem", { name: "Billing" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Profile" })).toBeHidden();
    await expect(page.getByRole("menuitem", { name: "Settings" })).toBeHidden();
    await expect(page.locator("#filter-empty")).toHaveCount(0);
    await page.keyboard.press("ArrowDown");
    const billing = page.getByRole("menuitem", { name: "Billing" });
    await expect(billing).toHaveAttribute("data-highlighted", "");
    await expect(input).toHaveAttribute(
      "aria-activedescendant",
      (await billing.getAttribute("id")) ?? "",
    );
    await expect(input).toBeFocused();
    await input.fill("zzz");
    await expect(page.locator("#filter-empty")).toHaveText("No results");
    await expect(page.locator("#group-account")).toBeHidden();
    await page.locator("#filter-clear").click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(
      page.getByRole("menuitem", { name: "Settings" }),
    ).toBeVisible();
    await input.pressSequentially("set");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#picked")).toHaveText("settings");
    await expect.poll(() => isOpen(page, "#filter-menu")).toBe(false);
    await page.locator("#filter-trigger").click();
    await expect(page.locator("#filter-input")).toHaveValue("");
  });

  test("arrow sits under the trigger, backdrop mounts while open", async ({
    fixture,
  }) => {
    const page = await fixture("menu-extras");
    await expect(page.locator("#backdrop")).toBeHidden();
    await page.locator("#arrow-trigger").click();
    await expect.poll(() => isOpen(page, "#arrow-menu")).toBe(true);
    await expect(page.locator("#backdrop")).toHaveAttribute("data-open", "");
    await expect(page.locator("#arrow")).toHaveAttribute("data-side", "bottom");
    const center = (selector: string) =>
      page.locator(selector).evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return rect.left + rect.width / 2;
      });
    await expect
      .poll(async () =>
        Math.abs((await center("#arrow")) - (await center("#arrow-trigger"))),
      )
      .toBeLessThan(2);
  });
});
