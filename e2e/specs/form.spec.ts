import { expect, test } from "./fixture";

test.describe("Form", () => {
  test("invalid submit focuses the first invalid field, revalidates on change", async ({
    fixture,
  }) => {
    const page = await fixture("form");
    await expect(page.locator("#form")).toHaveAttribute("novalidate", "");
    await page.locator("#submit").click();
    await expect(page.locator("#email")).toBeFocused();
    await expect(page.locator("#email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#email-error")).not.toHaveText("");
    await expect(page.getByRole("checkbox", { name: "Terms" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#values")).toHaveText("");
    await page.locator("#email").fill("a@b.c");
    await expect(page.locator("#email")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.locator("#email").fill("nope");
    await expect(page.locator("#email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.locator("#email").fill("a@b.c");
    await page.getByRole("checkbox", { name: "Terms" }).click();
    await expect(
      page.getByRole("checkbox", { name: "Terms" }),
    ).not.toHaveAttribute("aria-invalid", "true");
  });

  test("onFormSubmit gets values, server errors show and clear on change", async ({
    fixture,
  }) => {
    const page = await fixture("form");
    await page.locator("#email").fill("a@b.c");
    await page.locator("#username").fill("taken");
    await page.getByRole("checkbox", { name: "Terms" }).click();
    await page.locator("#submit").click();
    await expect(page.locator("#values")).toHaveText(
      'none:{"email":"a@b.c","username":"taken","terms":true}',
    );
    await expect(page.locator("#username-error")).toHaveText(
      "Username is taken",
    );
    await expect(page.locator("#username")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#username")).toBeFocused();
    await page.locator("#username").fill("free");
    await expect(page.locator("#username-error")).toHaveCount(0);
  });
});
