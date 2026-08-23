import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("Admin approval creates an additional Provider staff membership", async ({
  page,
  browser,
}) => {
  test.setTimeout(45_000);
  const adminEmail = `elumi-provider-admin+${Date.now()}@example.com`;
  const adminPassword = "LocalProviderAdminPassphrase 123!";
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fadmin$/);
  execFileSync(
    process.execPath,
    ["scripts/create-local-e2e-user.mjs", adminEmail, adminPassword],
    { cwd: process.cwd() },
  );
  execFileSync(
    process.execPath,
    ["scripts/assign-local-admin.mjs", adminEmail],
    { cwd: process.cwd() },
  );
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/admin/providers/new");
  const slug = `staff-e2e-${Date.now()}`;
  await page.getByLabel("Slug").fill(slug);
  await page.getByLabel("Name", { exact: true }).fill("Staff E2E Provider");
  await page.getByRole("button", { name: "Create Provider" }).click();
  await page.getByRole("link", { name: "Edit Provider" }).first().click();
  await page.getByRole("button", { name: "Activate Provider" }).click();
  await page.getByRole("button", { name: "Activate Provider" }).click();
  const providerUrl = page.url();
  const providerId = providerUrl.split("/").pop()!;
  const memberEmail = `elumi-provider-member+${Date.now()}@example.com`;
  const memberPassword = "LocalProviderMemberPassphrase 123!";
  execFileSync(
    process.execPath,
    ["scripts/create-local-e2e-user.mjs", memberEmail, memberPassword],
    { cwd: process.cwd() },
  );
  const memberContext = await browser.newContext();
  const memberPage = await memberContext.newPage();
  await memberPage.goto("/sign-in");
  await memberPage.getByLabel("Email").fill(memberEmail);
  await memberPage.getByLabel("Password").fill(memberPassword);
  await memberPage.getByRole("button", { name: "Sign in" }).click();
  await expect(memberPage).toHaveURL(/\/account$/);
  await memberPage.goto(`/providers/${slug}`);
  await memberPage.getByRole("link", { name: "Claim this provider" }).click();
  await memberPage.getByRole("button", { name: "Claim this provider" }).click();
  await expect(memberPage.getByRole("status")).toContainText("submitted");
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/admin/operations");
  await page
    .locator(`[data-provider-id="${providerId}"]`)
    .getByRole("button", { name: "Approve claim" })
    .click();
  await expect(page.getByRole("status")).toContainText("completed");
  await page.goto(`/admin/providers/${providerId}`);
  await expect(
    page.getByRole("heading", { name: "Provider memberships" }),
  ).toBeVisible();
  await expect(page.getByRole("listitem")).toContainText("active");
  await memberContext.close();
});
