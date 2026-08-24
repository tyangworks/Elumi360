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
  await expect(page.locator("input[name='code']")).toHaveCount(0);
  await expect(page.locator("input[name='slug']")).toHaveCount(0);

  const generatedName = "E2E Generated " + Date.now();
  const createPanel = page.getByRole("region", {
    name: "Add governed taxonomy",
  });
  await createPanel.getByLabel("English label").fill(generatedName);
  await createPanel.getByLabel("Simplified Chinese label").fill("自动分类");
  await createPanel
    .getByRole("button", { name: "Create Activity Category", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: generatedName }),
  ).toBeVisible();
  await createPanel.getByRole("tab", { name: "Create alias" }).click();

  const aliasForm = page.locator("form").filter({ hasText: "Create alias" });
  const alias = "E2E internal synonym " + Date.now();
  await aliasForm.getByLabel("Alias or synonym").fill(alias);
  await aliasForm
    .locator("select[name='activity_category_id']")
    .selectOption({ index: 1 });
  await aliasForm.getByRole("button", { name: "Create alias" }).click();
  await expect(aliasForm.getByRole("status")).toContainText(
    "Taxonomy change saved.",
  );
  await createPanel.getByRole("tab", { name: "Create Provider Type" }).click();
  const typeName = "E2E Provider Type " + Date.now();
  await createPanel.getByLabel("English label").fill(typeName);
  await createPanel.getByLabel("Simplified Chinese label").fill("服务类型");
  await createPanel
    .getByRole("button", { name: "Create Provider Type", exact: true })
    .last()
    .click();
  await expect(page.getByRole("heading", { name: typeName })).toBeVisible();

  const generatedCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: generatedName, exact: true }),
  });
  const renamedName = generatedName + " Renamed";
  await generatedCard.getByText("View details and rename").click();
  await generatedCard.getByLabel("English label").fill(renamedName);
  await generatedCard
    .getByLabel("Simplified Chinese label")
    .fill("自动分类重命名");
  await generatedCard
    .getByRole("button", { name: "Save renamed labels" })
    .click();
  await expect(
    page.getByRole("heading", { name: renamedName, exact: true }),
  ).toBeVisible();

  const generatedSlug = generatedName
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-");
  await page.goto("/categories/" + generatedSlug);
  await expect(
    page.getByRole("heading", { name: renamedName, exact: true }),
  ).toBeVisible();
  await page.goto("/admin/taxonomy?refresh=" + Date.now());

  page.on("dialog", (dialog) => dialog.accept());
  const sourceCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: renamedName, exact: true }),
  });
  const successor = sourceCard.locator("select[name='successor_id']");
  await expect(successor).toBeVisible();
  await successor.selectOption({ index: 1 });
  await sourceCard.getByRole("button", { name: "Deprecate / merge" }).click();
  await page.goto("/admin/taxonomy?refresh=" + Date.now());
  const deprecatedSourceCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: renamedName, exact: true }),
  });
  await expect(deprecatedSourceCard.getByText("Deprecated")).toBeVisible();

  await page.goto("/admin/taxonomy");
  await page.getByLabel(/Language|语言/).selectOption("zh");
  await expect(page.getByRole("heading", { name: "分类治理" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("main")).toBeVisible();
});
