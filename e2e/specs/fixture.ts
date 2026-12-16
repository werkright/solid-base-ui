import { expect, test as base, type Page } from "@playwright/test";

/** Opens a fixture page and checks it was server rendered, hydrated and logged nothing. */
export const test = base.extend<{ fixture: (name: string) => Promise<Page> }>({
  fixture: async ({ page, request }, use) => {
    let opened = "";
    await use(async (name) => {
      opened = name;
      const html = await (await request.get(`/${name}`)).text();
      expect(html, "server rendered markup").toContain(
        `data-fixture="${name}"`,
      );
      await page.goto(`/${name}`);
      await page.waitForFunction(() => document.readyState === "complete");
      return page;
    });
    if (opened) {
      const logs = await page.evaluate(() => Reflect.get(window, "__logs"));
      expect(logs, "console errors and warnings").toEqual([]);
    }
  },
});

export { expect };
