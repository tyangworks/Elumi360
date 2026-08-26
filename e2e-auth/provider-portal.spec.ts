import { expect, test } from "@playwright/test";

test("Provider can create an inactive draft from the localized portal", async ({
  page,
}) => {
  test.setTimeout(30000);
  const email = `elumi-provider-e2e+${Date.now()}@example.com`;
  const password = "LocalProviderPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await expect(
    page.getByRole("link", { name: "Find an existing Provider to claim" }),
  ).toBeVisible({ timeout: 15000 });
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("E2E Provider Draft");
  await page.getByLabel("Location name").fill("Draft studio");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await expect(
    page.getByRole("heading", { name: "E2E Provider Draft" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /E2E Provider Draft.*Inactive/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await expect(page).toHaveURL(/\/provider\/[0-9a-f-]+(?:#profile)?$/, {
    timeout: 15000,
  });
  await expect(
    page.getByRole("heading", { name: "Manage locations" }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Draft studio")).toBeVisible();
});

test("Provider workspace switches only among managed Providers and has an All Providers view", async ({
  page,
}) => {
  test.setTimeout(30000);
  const email = `elumi-provider-switching+${Date.now()}@example.com`;
  const password = "LocalProviderSwitchingPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });

  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Switching Provider One");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.goto("/provider?provider=all");
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await expect(page).toHaveURL(/\/provider\/create$/, { timeout: 15000 });
  await page.getByLabel("Provider name").fill("Switching Provider Two");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });

  await page.goto("/provider?provider=all");
  await expect(
    page.getByRole("heading", { name: "All Providers" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Switching Provider One/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Switching Provider Two/ }),
  ).toBeVisible();
  const chooser = page.getByRole("combobox", { name: "Provider workspace" });
  await chooser.selectOption({ label: "Switching Provider One" });
  await page.getByRole("button", { name: "Open workspace" }).click();
  await expect(page).toHaveURL(/\/provider\?provider=[0-9a-f-]+$/);
  await expect(
    page.getByRole("heading", { name: "Switching Provider One" }),
  ).toBeVisible();

  const unauthorized = await page.goto(
    `/provider?provider=${crypto.randomUUID()}`,
  );
  expect(unauthorized).toBeTruthy();
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
});

test("Provider can update public profile fields and review the safe draft projection", async ({
  page,
}) => {
  const email = `elumi-profile-e2e+${Date.now()}@example.com`;
  const password = "LocalProfileE2EPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Profile E2E Provider");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await page
    .locator('textarea[name="description"]')
    .fill("Public profile description");
  await page
    .locator('input[name="website_url"]')
    .fill("https://example.com/profile-e2e");
  await page
    .locator("#profile")
    .getByRole("button", { name: "Save Provider profile" })
    .click();
  await expect(page).toHaveURL(/\/provider\/[^/]+#profile$/, {
    timeout: 15000,
  });
  await page
    .getByRole("navigation", { name: "Provider management navigation" })
    .getByRole("link", { name: "View Public Page" })
    .click();
  await expect(page).toHaveURL(/\/provider\/[^/]+\/preview$/);
  await expect(
    page.getByRole("heading", { name: "Profile E2E Provider" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Provider management navigation" }),
  ).toHaveCount(1);
  await expect(page.getByText("Provider managers")).toHaveCount(0);
});

test("Provider can complete the Location workflow without knowing database IDs", async ({
  page,
}) => {
  const email = `elumi-location-e2e+${Date.now()}@example.com`;
  const password = "LocalLocationE2EPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Location E2E Provider");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await expect(page).toHaveURL(/\/provider\/[0-9a-f-]+(?:#profile)?$/, {
    timeout: 15000,
  });
  await expect(
    page.getByRole("heading", { name: "Manage locations" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add location" }).click();
  await page.getByLabel("Location name").fill("Main studio");
  await page.getByLabel("city").fill("Toronto");
  await page.getByRole("button", { name: "Save location" }).click();
  await expect(page.getByText("Main studio")).toBeVisible();
});

test("Provider can create and publish a Program without database IDs", async ({
  page,
}) => {
  const email = `elumi-program-e2e+${Date.now()}@example.com`;
  const password = "LocalProgramE2EPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Program E2E Provider");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await page
    .getByRole("heading", { name: "Programs" })
    .scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Create program" }).click();
  await page
    .locator('select[name="activity_category_id"]')
    .selectOption({ index: 1 });
  await page.getByLabel("English title", { exact: true }).fill("Intro Program");
  await page.getByLabel("Chinese title", { exact: true }).fill("入门项目");
  await page.getByRole("button", { name: "Save location" }).last().click();
  await expect(
    page
      .getByRole("region", { name: "Programs" })
      .getByRole("heading", { name: "Intro Program" }),
  ).toBeVisible();
});

test("Provider can create a bounded Session under a Program without database IDs", async ({
  page,
}) => {
  test.setTimeout(30000);
  const email = `elumi-session-e2e+${Date.now()}@example.com`;
  const password = "LocalSessionE2EPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Session E2E Provider");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await page.getByRole("button", { name: "Create program" }).click();
  await page
    .locator('select[name="activity_category_id"]')
    .selectOption({ index: 1 });
  await page.locator('input[name="title_en"]').last().fill("Session Program");
  await page.locator('input[name="title_zh"]').last().fill("场次项目");
  await page.getByRole("button", { name: "Save location" }).last().click();
  await expect(
    page.getByRole("heading", { name: "Session Program" }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add session" }).click();
  await page.locator('input[name="title_en"]').last().fill("Spring Session");
  await page.locator('input[name="title_zh"]').last().fill("春季场次");
  await page
    .locator('select[name="recurrence_frequency"]')
    .selectOption("weekly");
  await page
    .locator('input[name="recurrence_weekdays"][value="monday"]')
    .check();
  await page.locator('input[name="start_time"]').last().fill("09:00");
  await page.locator('input[name="end_time"]').last().fill("10:00");
  await page.getByRole("button", { name: "Save session" }).click();
  await expect(
    page.getByRole("heading", { name: "Spring Session" }),
  ).toBeVisible({ timeout: 15000 });
  await page.locator('input[name="starts_at"]').last().fill("2026-01-10T09:00");
  await page.locator('input[name="ends_at"]').last().fill("2026-01-10T10:00");
  await page.locator('input[name="timezone"]').last().fill("America/Toronto");
  await page.getByRole("button", { name: "Add occurrence" }).click();
  await expect(
    page.getByRole("region", { name: "Occurrences" }).getByRole("status"),
  ).toContainText("saved");
  const occurrences = page.getByRole("region", { name: "Occurrences" });
  await occurrences.getByRole("button", { name: "Edit" }).click();
  await occurrences
    .locator('input[name="ends_at"]')
    .last()
    .fill("2026-01-10T10:30");
  await occurrences.getByRole("button", { name: "Save occurrence" }).click();
  await expect(occurrences.getByRole("status")).toContainText("saved");
  const inventory = page.getByRole("region", {
    name: "Inventory & availability",
  });
  await inventory.locator('input[name="capacity"]').fill("12");
  await inventory.getByRole("button", { name: "Add Inventory" }).click();
  await expect(inventory.getByRole("status")).toContainText("saved");
});

test("Provider management rejects a direct nonexistent Provider route", async ({
  page,
}) => {
  const email = `elumi-provider-route-e2e+${Date.now()}@example.com`;
  const password = "LocalProviderRoutePassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.goto(`/provider/${crypto.randomUUID()}`);
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
});

test("Provider management settles each empty module independently", async ({
  page,
}) => {
  const email = `elumi-provider-settlement-e2e+${Date.now()}@example.com`;
  const password = "LocalProviderSettlementPassphrase 123!";
  await page.goto("/provider/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/provider$/, { timeout: 15000 });
  await page.getByRole("link", { name: "Create a Provider" }).click();
  await page.getByLabel("Provider name").fill("Settlement E2E Provider");
  await page.getByRole("button", { name: "Save Provider profile" }).click();
  await page.getByRole("link", { name: "Edit Provider profile" }).click();
  await expect(page).toHaveURL(/\/provider\/[0-9a-f-]+(?:#profile)?$/, {
    timeout: 15000,
  });

  for (const heading of [
    "Manage locations",
    "Programs",
    "Sessions",
    "Occurrences",
    "Inventory & availability",
  ]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await expect(
    page.getByText(
      /Loading (profile|locations|programs|sessions|occurrences|inventory)/i,
    ),
  ).toHaveCount(0);
  await expect(
    page.getByText("No public locations are listed yet."),
  ).toBeVisible();
  await expect(page.getByText("No programs yet.")).toBeVisible();
});
