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
  await memberPage
    .getByLabel("Your relationship to this Provider")
    .selectOption({ label: "Manager" });
  await memberPage
    .getByLabel("Why are you connected to this Provider?")
    .fill("I represent this Provider and can provide supporting evidence.");
  await memberPage.locator("#claim-evidence").setInputFiles({
    name: "provider-evidence.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 local evidence fixture"),
  });
  await memberPage.getByRole("button", { name: "Claim this provider" }).click();
  await expect(memberPage.getByRole("status")).toContainText("submitted", {
    timeout: 20_000,
  });
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/admin/operations");
  const claimRow = page.locator(`[data-provider-id="${providerId}"]`);
  const claimId = (await claimRow.getAttribute("id"))!.replace("claim-", "");
  await claimRow.locator("summary").click();
  await expect(claimRow.getByText("provider-evidence.pdf")).toBeVisible();
  await expect(
    claimRow.getByRole("link", { name: /provider-evidence\.pdf/ }),
  ).toHaveAttribute("href", /token=/);
  await claimRow
    .locator(`#claim-reason-${claimId}`)
    .fill("Please provide current evidence.");
  await claimRow.getByRole("button", { name: "Request information" }).click();
  await expect(page.getByRole("status")).toContainText("completed");
  await memberPage.goto("/account/provider-claims");
  await expect(memberPage).toHaveURL(/\/account\/provider-claims/);
  await expect(
    memberPage.getByText("More information requested"),
  ).toBeVisible();
  const resubmission = memberPage.getByTestId(
    `provider-claim-resubmission-${claimId}`,
  );
  await resubmission
    .getByLabel("Why are you connected to this Provider?")
    .fill(
      "I represent this Provider and can provide updated supporting evidence.",
    );
  await resubmission
    .getByLabel("Additional information for the reviewer")
    .fill("The requested evidence is attached to this claim.");
  await resubmission.getByRole("button", { name: "Resubmit claim" }).click();
  await expect(memberPage.getByRole("status")).toContainText("resubmitted");
  await page.goto("/admin/operations");
  const resubmittedClaimRow = page.locator(
    `[data-provider-id="${providerId}"]`,
  );
  await resubmittedClaimRow.locator("summary").click();
  await resubmittedClaimRow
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
