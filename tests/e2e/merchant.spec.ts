import { expect, test } from "@playwright/test";

test("merchant signup keeps the chosen destination across sign-in", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const next of [
    "/provider/create",
    "/provider/claims?provider=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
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
    await expect(page).toHaveURL("/provider/sign-in" + query);
    await page
      .locator("form")
      .getByRole("link", { name: "Create account" })
      .click();
    await expect(page).toHaveURL("/provider/sign-up" + query);
    await expect(page.getByText(/Use your individual account/)).toBeVisible();
  }
});

test("provider entry keeps search context and upgrades legacy sign-in links", async ({
  page,
}) => {
  const next = "/provider/claims?q=Music&page=2";
  const login = "/provider/sign-in?next=" + encodeURIComponent(next);
  const response = await page.request.get(next, { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(new URL(response.headers().location, response.url()).pathname).toBe(
    "/provider/sign-in",
  );
  await page.goto(next);
  await expect(page).toHaveURL(login);
  await page.goto(
    "/sign-in?next=" +
      encodeURIComponent("/account/provider-claims?q=Music&page=2"),
  );
  await expect(page).toHaveURL(login);
});

test("guest invitation and teaching routes preserve the organization login context", async ({
  page,
}) => {
  for (const path of [
    "/invitations/example-link",
    "/provider/teaching",
    "/provider/campus",
    "/provider/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/teaching",
    "/provider/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/students",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(
      "/provider/sign-in?next=" + encodeURIComponent(path),
    );
    const loginNext = page.locator(
      "form:has(input[name=password]) input[name=next]",
    );
    await expect(loginNext).toHaveValue(path);
    const locale = path.includes("invitation") ? "zh" : "en";
    await page.locator("#language-locale").selectOption(locale);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(loginNext).toHaveValue(path);
  }
});
