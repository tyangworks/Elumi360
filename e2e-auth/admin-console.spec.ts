import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("local admin can browse, create, edit, and confirm Provider lifecycle", async ({
  page,
}) => {
  const email = `elumi-admin-e2e+${Date.now()}@example.com`;
  const password = "LocalAdminPassphrase 123!";
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fadmin$/);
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
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Providers" })).toBeVisible();
  await page.getByRole("link", { name: "Add Provider" }).click();
  const slug = `admin-e2e-${Date.now()}`;
  await page.getByLabel("Slug").fill(slug);
  await page.getByLabel("Name", { exact: true }).fill("Admin E2E Provider");
  await page.getByRole("button", { name: "Create Provider" }).click();
  await expect(page).toHaveURL("/admin");
  await page.getByRole("link", { name: "Edit Provider" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Edit Provider" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Activate Provider" }).click();
  await expect(page.getByText(/Confirm this lifecycle change/)).toBeVisible();
  await page.getByRole("button", { name: "Activate Provider" }).click();

  const providerUrl = page.url();
  const secondPage = await page.context().newPage();
  await secondPage.goto(providerUrl);
  await page.getByLabel("Name", { exact: true }).fill("Admin E2E Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForTimeout(750);
  await secondPage.getByLabel("Name", { exact: true }).fill("Admin E2E Stale");
  await secondPage.getByRole("button", { name: "Save changes" }).click();
  await expect(
    secondPage.getByRole("alert").filter({ hasText: "changed" }),
  ).toBeVisible();
  await secondPage.close();

  await page.goto("/admin/operations");
  await expect(
    page.getByRole("heading", { name: "Admin operations" }),
  ).toBeVisible();
  await page.getByLabel("Language").selectOption("zh");
  await expect(page).toHaveURL(/\/admin\/operations$/);
  await expect(page.getByRole("heading", { name: "管理员操作" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("main")).toBeVisible();
  await page.locator("#language-locale").selectOption("en");
  await page.goto("/admin/imports");
  await page
    .getByLabel(/CSV preview|CSV 预览/)
    .fill(
      "source_record_id,source_url,name,slug\nworkbench-1,https://source.example/workbench,Workbench Provider,workbench-provider",
    );
  await page.getByRole("button", { name: /Preview import|预览导入/ }).click();
  await expect(page.getByText(/1 rows/)).toBeVisible();
  await page.getByLabel(/Source run ID|来源运行 ID/).fill(`run-${Date.now()}`);
  await page
    .getByRole("button", { name: /Commit valid rows|提交有效行/ })
    .click();
  await expect(page.getByRole("status")).toContainText(
    /1 committed|已提交 1|重复 1/,
  );
  const mixedRunId = `run-mixed-${Date.now()}`;
  await page
    .getByLabel(/CSV preview|CSV 预览/)
    .fill(
      "source_record_id,name,slug\nworkbench-1,Workbench Provider,workbench-provider\nmixed-valid,Mixed Valid,mixed-valid\nmixed-invalid,,",
    );
  await page.getByRole("button", { name: /Preview import|预览导入/ }).click();
  await page.getByLabel(/Source run ID|来源运行 ID/).fill(mixedRunId);
  await page
    .getByRole("button", { name: /Commit valid rows|提交有效行/ })
    .click();
  await expect(page.getByRole("status")).toContainText(/1 committed|已提交 1/);
  await expect(page.getByRole("status")).toContainText(/1 duplicate|重复 1/);

  const exportResponse = await page.request.get(
    `/api/admin/providers/export?q=${encodeURIComponent("workbench-provider")}`,
  );
  expect(exportResponse.ok()).toBe(true);
  const exportCsv = await exportResponse.text();
  expect(exportCsv).toContain(
    "id,source_record_id,source_url,source_key,source_run_id",
  );
  expect(exportCsv).toContain("status,created_at,updated_at");
  expect(exportCsv).toContain("https://source.example/workbench");
});

test("signed-in non-admin is denied the admin console", async ({ page }) => {
  const email = `elumi-user-e2e+${Date.now()}@example.com`;
  const password = "LocalUserPassphrase 123!";
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount/);
  execFileSync(
    process.execPath,
    ["scripts/create-local-e2e-user.mjs", email, password],
    { cwd: process.cwd(), stdio: "inherit" },
  );
  execFileSync(process.execPath, ["scripts/confirm-local-user.mjs", email], {
    cwd: process.cwd(),
    stdio: "inherit",
  });
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
});
