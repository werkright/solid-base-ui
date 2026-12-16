import { expect, test } from "./fixture";

test.describe("Field", () => {
  test("wires label, description and error to the control", async ({
    fixture,
  }) => {
    const page = await fixture("field");
    const control = page.locator("#name");
    await expect(page.locator("#name-label")).toHaveAttribute("for", "name");
    await expect(control).toHaveAttribute("aria-labelledby", "name-label");
    await expect(control).toHaveAttribute(
      "aria-describedby",
      "name-description",
    );
    await expect(page.locator("#name-error")).toHaveCount(0);
    await page.locator("#name-label").click();
    await expect(control).toBeFocused();
    await expect(page.locator("#name-field")).toHaveAttribute(
      "data-focused",
      "",
    );
    await control.fill("ab");
    await expect(page.locator("#name-field")).toHaveAttribute("data-dirty", "");
    await expect(page.locator("#name-field")).toHaveAttribute(
      "data-filled",
      "",
    );
    await control.blur();
    await expect(page.locator("#name-field")).toHaveAttribute(
      "data-touched",
      "",
    );
    await expect(page.locator("#name-field")).toHaveAttribute(
      "data-invalid",
      "",
    );
    await expect(control).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#name-error")).not.toHaveText("");
    await expect(page.locator("#name-validity")).toHaveText("false");
    const describedBy = await control.getAttribute("aria-describedby");
    expect(describedBy?.split(" ")).toContain("name-error");
    await control.fill("");
    await control.blur();
    await expect(page.locator("#name-missing")).toHaveText("Name is required");
    await control.fill("Ada Lovelace");
    await control.blur();
    await expect(page.locator("#name-field")).toHaveAttribute("data-valid", "");
    await expect(control).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#name-error")).toHaveCount(0);
    await expect(page.locator("#name-validity")).toHaveText("true");
  });

  test("validate on change with debounce, async validate with several errors", async ({
    fixture,
  }) => {
    const page = await fixture("field");
    const user = page.locator("#user");
    await user.pressSequentially("admin", { delay: 10 });
    await expect(page.locator("#user-error")).toHaveText("Name taken");
    await expect(page.locator("#validated")).toHaveText("1");
    await user.press("Backspace");
    await expect(page.locator("#user-error")).toHaveCount(0);
    const asyncControl = page.locator("#async");
    await asyncControl.fill("bad");
    await asyncControl.blur();
    await expect(page.locator("#async-error li")).toHaveText([
      "Bad value",
      "Try again",
    ]);
    await asyncControl.fill("good");
    await asyncControl.blur();
    await expect(page.locator("#async-error")).toHaveCount(0);
  });

  test("disabled field and external invalid", async ({ fixture }) => {
    const page = await fixture("field");
    await expect(page.locator("#disabled")).toBeDisabled();
    await expect(page.locator("#disabled-field")).toHaveAttribute(
      "data-disabled",
      "",
    );
    await expect(page.locator("#disabled-label")).toHaveAttribute(
      "data-disabled",
      "",
    );
    await expect(page.locator("#external-control")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#external-error")).toHaveText("Always shown");
  });

  test("non native labels focus their control through shadow roots", async ({
    fixture,
  }) => {
    const page = await fixture("field");
    const label = page.locator("#shadow-label");
    await expect(label).not.toHaveAttribute("for");
    await label.click();
    await expect(page.locator("#shadow-control")).toBeFocused();
    await page.locator("#shadow-outer-label").click();
    await expect(page.locator("#light-control")).toBeFocused();
    await label.dblclick();
    await expect(page.locator("#shadow-control")).toBeFocused();
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      "",
    );
  });

  test("a textarea Field.Control tracks its value, state and validation", async ({
    fixture,
  }) => {
    const page = await fixture("field");
    const bio = page.locator("#bio");
    expect(await bio.evaluate((el) => el.localName)).toBe("textarea");
    await expect(bio).not.toHaveAttribute("data-dirty");
    await expect(bio).not.toHaveAttribute("data-filled");
    await bio.fill("abc");
    await expect(page.locator("#bio-value")).toHaveText("abc");
    await expect(bio).toHaveAttribute("data-dirty", "");
    await expect(bio).toHaveAttribute("data-filled", "");
    await expect(bio).toHaveAttribute("data-invalid", "");
    await expect(page.locator("#bio-field")).toHaveAttribute(
      "data-invalid",
      "",
    );
    await expect(page.locator("#bio-error")).not.toBeEmpty();
    await bio.fill("long enough");
    await expect(page.locator("#bio-value")).toHaveText("long enough");
    await expect(bio).toHaveAttribute("data-valid", "");
    await expect(page.locator("#bio-error")).toHaveCount(0);
  });
});
