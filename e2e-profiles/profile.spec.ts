import { expect, test } from "@playwright/test";

test("local profile creation, update, persistence, and clear", async ({
  page,
}) => {
  const email = `elumi-profile-e2e+${Date.now()}@example.com`;
  const password = "LocalProfilePassphrase 123!";

  await page.goto("/account/profile");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount%2Fprofile/);
  await page.getByRole("link", { name: "Create one" }).click();
  await expect(page).toHaveURL(/\/sign-up(?:\?|$)/);
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account$/);

  await page.getByRole("link", { name: "Edit profile" }).click();
  await expect(page).toHaveURL(/\/account\/profile$/);
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();

  const displayName = "Elumi Test 用户";
  const input = page.getByLabel("Display name");
  await expect(input).toHaveValue("");
  await input.fill(displayName);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toHaveText("Profile saved.");
  await page.reload();
  await expect(input).toHaveValue(displayName);

  await input.fill("");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toHaveText("Profile saved.");
  await page.reload();
  await expect(input).toHaveValue("");
});
