import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("local admin can browse, create, edit, and confirm Provider lifecycle", async ({
  page,
}) => {
  test.setTimeout(45_000);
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
  await expect(
    page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link", { name: "Operations workspace" }),
  ).toHaveAttribute("aria-current", "page");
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
  await page.waitForTimeout(750);
  await page.reload();

  const providerUrl = page.url();
  const providerId = providerUrl.split("/").pop()!;
  await page.goto(`/providers/${slug}`);
  await page.getByRole("link", { name: "Claim this provider" }).click();
  await page
    .getByLabel("Your relationship to this Provider")
    .selectOption({ label: "Manager" });
  await page
    .getByLabel("Why are you connected to this Provider?")
    .fill("I represent this Provider and can provide supporting evidence.");
  await page.getByRole("button", { name: "Claim this provider" }).click();
  await expect(page.getByRole("status")).toContainText("submitted");

  await page.goto("/admin/operations");
  await expect(
    page.getByRole("main").getByText("Pending Provider claims"),
  ).toBeVisible();
  await page.locator("#claims summary").first().click();
  await page.getByRole("button", { name: "Approve claim" }).click();
  await expect(page.getByRole("status")).toContainText("completed");

  await page.goto(providerUrl);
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
  await secondPage.reload();
  await secondPage
    .getByLabel("Name", { exact: true })
    .fill("Admin E2E Recovered");
  await secondPage.getByRole("button", { name: "Save changes" }).click();
  await secondPage.waitForTimeout(750);
  await secondPage.reload();
  await expect(secondPage.getByLabel("Name", { exact: true })).toHaveValue(
    "Admin E2E Recovered",
  );
  await secondPage.close();

  await page.goto("/admin/operations");
  await expect(
    page.getByRole("heading", { name: "Admin operations" }),
  ).toBeVisible();
  await page.getByLabel(/Language|语言/).selectOption("zh");
  await expect(page).toHaveURL(/\/admin\/operations$/);
  await expect(page.getByRole("heading", { name: "管理员操作" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("main")).toBeVisible();
  const adminMenu = page
    .getByRole("navigation", { name: /Admin navigation|管理导航/ })
    .getByRole("button");
  await adminMenu.click();
  await expect(adminMenu).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("link", { name: /Audit history|Historique d’audit|审计历史/ })
    .click();
  await expect(adminMenu).toHaveAttribute("aria-expanded", "false");
  await page.goto("/admin/operations");
  await page.locator("#language-locale").selectOption("en");
  await expect(
    page.getByRole("heading", { name: "Admin operations" }),
  ).toBeVisible();
  const importCsv = async (
    contents: string,
    sourceUrl = "",
    resolveUnknown = false,
  ) => {
    await page.goto("/admin/imports");
    await expect(
      page.getByRole("heading", { name: "Provider import workbench" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Choose CSV file|选择 CSV 文件/ }),
    ).toBeVisible();
    await page.locator('[data-testid="provider-import-file"]').setInputFiles({
      name: "provider-import.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(contents),
    });
    await expect(
      page.getByText("Selected file: provider-import.csv"),
    ).toBeVisible();
    if (sourceUrl) await page.getByLabel(/Source URL|来源 URL/).fill(sourceUrl);
    await page
      .getByRole("button", { name: /Continue|继续/ })
      .first()
      .click();
    if (resolveUnknown) {
      await page
        .getByRole("row")
        .filter({ hasText: "mystery_notes" })
        .getByRole("combobox")
        .selectOption("description");
    }
    await page.getByRole("button", { name: /Continue|继续/ }).click();
    await expect(
      page.getByRole("heading", {
        name: /Preview and data quality|预览和数据质量/,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Commit valid rows|提交有效行/ })
      .click();
    return page.getByRole("status");
  };

  await expect(
    await importCsv(
      "source_record_id,name,mystery_notes,slug\nworkbench-1,Workbench Provider,Imported through mapping,workbench-provider",
      "https://source.example/workbench",
      true,
    ),
  ).toContainText(/Committed [01]|已提交 [01]/);
  const status = await importCsv(
    "source_record_id,name,slug\nworkbench-1,Workbench Provider,workbench-provider\nmixed-valid,Mixed Valid,mixed-valid\nmixed-invalid,,",
  );
  await expect(status).toContainText(/duplicate[s]? [12]|重复 [12]/);

  const locationSlug = `location-provider-${Date.now()}`;
  await expect(
    await importCsv(
      `name,slug,locations\nLocation Provider,${locationSlug},"[{""name"":""Main studio"",""city"":""Toronto""}]"`,
    ),
  ).toContainText(/Committed 1|已提交 1/);

  const exportResponse = await page.request.get(
    `/api/admin/providers/export?q=${encodeURIComponent("workbench-provider")}`,
  );
  expect(exportResponse.ok()).toBe(true);
  const exportCsv = await exportResponse.text();
  expect(exportCsv).toContain("contract_version,id,source_record_id");
  expect(exportCsv).toContain(
    "id,source_record_id,source_url,source_key,source_run_id",
  );
  expect(exportCsv).toContain("status,created_at,updated_at");
  expect(exportCsv).toContain("https://source.example/workbench");
  const locationExportResponse = await page.request.get(
    `/api/admin/providers/export?q=${encodeURIComponent(locationSlug)}`,
  );
  expect(locationExportResponse.ok()).toBe(true);
  expect(await locationExportResponse.text()).toContain("Main studio");

  await page.goto("/admin/audit");
  await expect(
    page.getByRole("heading", { name: /Audit history|审计历史/ }),
  ).toBeVisible();
  await expect(
    page.locator("article").filter({ hasText: "status_change" }).first(),
  ).toBeVisible();
  await page.goto("/admin/audit?action=claim_review&outcome=success");
  const claimAudit = page
    .locator("article")
    .filter({ hasText: "claim_review" })
    .first();
  await expect(claimAudit).toContainText(/Recovery guidance|恢复建议/);
  await expect(claimAudit).toContainText(/Summary|摘要/);
  await page.goto("/admin/audit?action=update&target=provider&outcome=failed");
  const failedAudit = page
    .locator("article")
    .filter({ hasText: /Recovery guidance|恢复建议/ })
    .first();
  await expect(failedAudit).toContainText(/conflict|冲突/);
  await expect(failedAudit).toContainText(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
  );
  await expect(failedAudit).toContainText(providerId);
  await page.goto("/admin/audit?action=update&target=provider&outcome=success");
  const successfulAudit = page
    .locator("article")
    .filter({ hasText: /Recovery guidance|恢复建议/ })
    .first();
  await expect(successfulAudit).toContainText(/success|成功/);
  await expect(successfulAudit).toContainText(providerId);
  await expect(successfulAudit).toContainText(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
  );
  await page.getByLabel(/Language|语言/).selectOption("zh");
  await expect(page.getByRole("heading", { name: "审计历史" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("main")).toBeVisible();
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
  await page.goto("/admin/audit");
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
});
