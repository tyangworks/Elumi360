import { expect, test } from "@playwright/test";

test("local email/password authentication lifecycle", async ({ page }) => {
  const email = `elumi-auth-e2e+${Date.now()}@example.com`;
  const password = "LocalAuthPassphrase 123!";

  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount/);

  await page.getByRole("link", { name: "Create account" }).last().click();
  await expect(page).toHaveURL(/\/sign-up(?:\?|$)/);
  await expect(
    page.getByRole("heading", { name: "Create account" }),
  ).toBeVisible();

  const emailInput = page.getByLabel("Email");
  await emailInput.fill(email);
  await expect(emailInput).toHaveValue(email);

  const passwordInput = page.getByLabel("Password", { exact: true });
  await passwordInput.fill(password);

  const confirmPasswordInput = page.getByLabel("Confirm password");
  await confirmPasswordInput.fill(password);

  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText("You are signed in.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount/);

  const signInEmailInput = page.getByLabel("Email");
  await signInEmailInput.fill(email);
  await expect(signInEmailInput).toHaveValue(email);

  const signInPasswordInput = page.getByLabel("Password");
  await signInPasswordInput.fill(password);

  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill(email);
  const invalidPasswordInput = page.getByLabel("Password");
  await invalidPasswordInput.fill("wrong password");
  await page.getByRole("button", { name: "Sign in" }).click();
  const invalidCredentialsAlert = page
    .getByRole("alert")
    .filter({ hasText: /^Email or password is incorrect\.$/ });
  await expect(invalidCredentialsAlert).toHaveText(
    "Email or password is incorrect.",
  );
  await expect(page).not.toHaveURL(/\/account$/);
});
