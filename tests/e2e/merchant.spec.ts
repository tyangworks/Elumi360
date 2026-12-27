import { expect, test } from "@playwright/test";

test("merchant signup keeps the chosen destination across sign-in", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const next of [
    "/provider/create",
    "/account/provider-claims?provider=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  ]) {
    const query = "?next=" + encodeURIComponent(next);
    await page.goto("/provider/sign-up" + query);
    await expect(page.getByText(/Use your individual account/)).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Create account" })
        .locator('form input[name="next"]'),
    ).toHaveValue(next);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
    await page
      .locator("form")
      .getByRole("link", { name: "Sign in", exact: true })
      .click();
    await expect(page).toHaveURL("/sign-in" + query);
    await page
      .locator("form")
      .getByRole("link", { name: "Create account" })
      .click();
    await expect(page).toHaveURL("/sign-up" + query);
    await expect(page.getByText(/Use your individual account/)).toBeVisible();
  }
});
