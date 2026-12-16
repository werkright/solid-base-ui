import { expect, test } from "./fixture";

test.describe("Input", () => {
  test("uncontrolled, controlled rewrite, field state", async ({ fixture }) => {
    const page = await fixture("input");
    await expect(page.locator("#plain")).toHaveValue("hello");
    await page.locator("#plain").fill("bye");
    await expect(page.locator("#plain")).toHaveValue("bye");
    await page.locator("#upper").pressSequentially("abc");
    await expect(page.locator("#upper")).toHaveValue("ABC");
    await expect(page.locator("#upper-state")).toHaveText("ABC");
    await expect(page.locator("#reason")).toHaveText("none");
    const email = page.locator("#email");
    await page.getByText("Email").click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("data-focused", "");
    await email.fill("x");
    await expect(email).toHaveAttribute("data-dirty", "");
    await expect(email).toHaveAttribute("data-filled", "");
    await email.blur();
    await expect(email).toHaveAttribute("data-touched", "");
    await expect(email).not.toHaveAttribute("data-focused", "");
  });
});
