import { execFileSync } from "node:child_process";

import { expect, test } from "@playwright/test";

test("local admin can select taxonomy entities for alias and merge workflows", async ({
  page,
}) => {
  test.setTimeout(45_000);
  const email = "elumi-taxonomy-e2e+" + Date.now() + "@example.com";
  const password = "LocalAdminPassphrase 123!";
  await page.goto("/admin/taxonomy");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fadmin%2Ftaxonomy$/);
  execFileSync(
    process.execPath,
    ["scripts/create-local-e2e-user.mjs", email, password],
    { cwd: process.cwd(), stdio: "inherit" },
  );
  execFileSync(process.execPath, ["scripts/assign-local-admin.mjs", email], {
    cwd: process.cwd(),
    stdio: "inherit",
  });
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/admin/taxonomy");
  await expect(
    page.getByRole("heading", { name: "Taxonomy governance" }),
  ).toBeVisible();

  const aliasForm = page.locator("form").filter({ hasText: "Create alias" });
  const alias = "E2E internal synonym " + Date.now();
  await aliasForm.getByLabel("Alias or synonym").fill(alias);
  await aliasForm.locator("select[name='activity_category_id']").selectOption({
    label: "Arts · arts",
  });
  await aliasForm.getByRole("button", { name: "Create alias" }).click();
  await expect(aliasForm.getByRole("status")).toContainText(
    "Taxonomy change saved.",
  );

  page.on("dialog", (dialog) => dialog.accept());
  const sourceCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Sports", exact: true }),
  });
  const successor = sourceCard.locator("select[name='successor_id']");
  await expect(successor).toBeVisible();
  await successor.selectOption({ label: "Arts · arts" });
  await sourceCard.getByRole("button", { name: "Deprecate / merge" }).click();
  await page.goto("/admin/taxonomy?refresh=" + Date.now());
  const deprecatedSourceCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Sports", exact: true }),
  });
  await expect(deprecatedSourceCard.getByText("Deprecated")).toBeVisible();

  await page.goto("/categories/arts");
  await expect(page.getByText(alias)).toHaveCount(0);
});
