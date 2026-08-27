import { expect, test } from "@playwright/test";

test("anonymous Provider entry preserves its safe sign-in destination", async ({
  page,
}) => {
  await page.goto("/provider");
  await expect(page).toHaveURL(/\/provider\/sign-in\?next=.*provider/);
});

test("Provider marketing entry reflects the authenticated workspace state", async ({
  page,
}) => {
  await page.goto("/for-providers");
  await expect(page.getByRole("link", { name: "Start free" })).toBeVisible();
  const email = `elumi-for-providers+${Date.now()}@example.com`;
  const password = "LocalForProvidersPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.goto("/for-providers");
  await expect(
    page.getByRole("link", { name: "Enter Provider workspace" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Start free" })).toHaveCount(0);
});

test("Provider management rejects malformed profile input and remains usable on mobile Chinese UI", async ({
  page,
}) => {
  test.setTimeout(60000);
  const email = `elumi-provider-management+${Date.now()}@example.com`;
  const password = "LocalProviderManagementPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Management Provider");
  await page
    .locator("form")
    .filter({ has: page.getByLabel("Social links JSON") })
    .getByRole("button", { name: "Save Provider profile" })
    .click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await expect(page.getByLabel("Public slug")).toHaveAttribute("readonly", "");
  await expect(
    page.getByRole("navigation", { name: "Provider management navigation" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  await page.getByRole("link", { name: "View Public Page" }).click();
  await expect(page).toHaveURL(/\/provider\/[^/]+\/preview$/);
  await page.goBack();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: "Locations" })).toBeVisible();
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole("heading", { name: "Profile", level: 1 }),
  ).toBeVisible();
  await page.getByLabel("Social links JSON").fill("not-json");
  await page
    .locator("form")
    .filter({ has: page.getByLabel("Social links JSON") })
    .getByRole("button", { name: "Save Provider profile" })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Check the Provider profile fields." }),
  ).toContainText("Check the Provider profile fields.");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Language").selectOption("zh");
  await expect(
    page.getByRole("heading", { name: "资料", level: 1 }),
  ).toBeVisible();
  const navigation = page.getByRole("navigation", {
    name: "服务机构管理导航",
  });
  await page.getByRole("button", { name: "打开菜单" }).click();
  await expect(navigation.getByRole("link", { name: "课程" })).toBeVisible();
  await expect(
    navigation.getByRole("link", { name: "开课计划" }),
  ).toBeVisible();
  await expect(navigation.getByRole("link", { name: "日程" })).toBeVisible();
  await expect(
    navigation.getByRole("link", { name: "容量与名额" }),
  ).toBeVisible();
  for (const [name, path] of [
    ["地点", "locations"],
    ["课程", "programs"],
    ["开课计划", "sessions"],
    ["日程", "occurrences"],
    ["容量与名额", "inventory"],
  ] as const) {
    const moduleLink = navigation.getByRole("link", { name });
    if (!(await moduleLink.isVisible())) {
      const menuButton = page.getByRole("button", {
        name: /打开菜单|关闭菜单/,
      });
      await expect(menuButton).toBeVisible({ timeout: 15000 });
      await menuButton.click();
    }
    await expect(moduleLink).toBeVisible();
    const href = await moduleLink.getAttribute("href");
    expect(href).toMatch(new RegExp(`/provider/[^/]+/${path}$`));
    await page.goto(href ?? "");
    await expect(page).toHaveURL(new RegExp(`/provider/[^/]+/${path}$`));
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  }
});

test("claim route preserves Provider context through safe sign-in redirect", async ({
  page,
}) => {
  const provider = "123e4567-e89b-12d3-a456-426614174000";
  await page.goto(`/claim?provider=${provider}`);
  await expect(page).toHaveURL(
    new RegExp(`/sign-in\\?next=.*provider.*${provider}`),
  );
});

test("account profile exposes minimal personal fields and security navigation", async ({
  page,
}) => {
  const email = `elumi-account-profile+${Date.now()}@example.com`;
  const password = "LocalAccountProfilePassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.goto("/account/profile");
  await expect(page.getByLabel("Display name")).toBeVisible();
  await expect(page.getByLabel("Contact phone (optional)")).toBeVisible();
  await expect(page.getByLabel("Preferred language")).toBeVisible();
  await expect(page.getByLabel("Timezone")).toHaveValue("UTC");
  await page.getByRole("link", { name: "Back to account" }).click();
  await page
    .getByRole("link", { name: "Account security", exact: true })
    .click();
  await expect(page).toHaveURL(/\/account\/security$/);
  await expect(
    page.getByRole("heading", { name: "Account security" }),
  ).toBeVisible();
});
