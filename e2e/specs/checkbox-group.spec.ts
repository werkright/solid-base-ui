import { expect, test } from "./fixture";

test.describe("CheckboxGroup", () => {
  test("parent checkbox cycles, children update, disabled child kept", async ({
    fixture,
  }) => {
    const page = await fixture("checkbox-group");
    const group = page.locator("#group");
    await expect(group).toHaveAttribute("role", "group");
    await expect(group).toHaveAttribute("aria-labelledby", "fruits-label");
    await expect(page.locator("label#fruits-label")).not.toHaveAttribute("for");
    const parent = page.locator("[role=checkbox][data-parent]");
    const apple = page.getByRole("checkbox", { name: "Apple" });
    const banana = page.getByRole("checkbox", { name: "Banana" });
    const cherry = page.getByRole("checkbox", { name: "Cherry" });
    await expect(parent).toHaveAttribute("aria-checked", "mixed");
    const controls = (await parent.getAttribute("aria-controls"))?.split(" ");
    expect(controls).toHaveLength(3);
    await expect(apple).toHaveAttribute("aria-checked", "true");
    await expect(cherry).toHaveAttribute("aria-disabled", "true");
    await parent.click();
    await expect(page.locator("#value")).toHaveText("apple,banana");
    await expect(parent).toHaveAttribute("aria-checked", "mixed");
    await parent.click();
    await expect(page.locator("#value")).toHaveText("");
    await expect(parent).toHaveAttribute("aria-checked", "false");
    await page.getByText("Banana").click();
    await expect(banana).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("#value")).toHaveText("banana");
    await page.getByText("All").click();
    await expect(page.locator("#value")).toHaveText("apple,banana");
    await expect(apple).toHaveAttribute("aria-checked", "true");
    await cherry.click({ force: true });
    await expect(cherry).toHaveAttribute("aria-checked", "false");
  });
});
