import { expect, test } from "@playwright/test";

test("home page loads with public product content", async ({ page }) => {
  for (const viewport of [375, 768, 1440]) {
    await page.setViewportSize({ width: viewport, height: 800 });
    const response = await page.goto("/");

    expect(response?.ok()).toBeTruthy();
    await expect(
      page.getByRole("heading", {
        name: "Find the right activity for your family.",
      }),
    ).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Primary navigation" }),
    ).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport);
  }
  await expect(
    page.getByRole("link", { name: "Explore providers" }).first(),
  ).toHaveAttribute("href", "/discover");
});

test("guest discovery keeps real Provider search, category, and acquisition paths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/discover");
  await expect(
    page.getByRole("heading", { name: "Discover activities" }),
  ).toBeVisible();
  await expect(page.getByLabel("Search providers")).toBeVisible();
  await page.getByLabel("Search providers").fill("Maple");
  await page.getByRole("button", { name: "Search activities" }).click();
  await expect(page).toHaveURL(/\/discover\?q=Maple(?:&.*)?$/);
  await expect(
    page.getByRole("link", { name: /Maple Arts Studio/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "For your business" }).last(),
  ).toHaveAttribute("href", "/for-providers");
  await page.locator("#language-locale").selectOption("zh");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
  await expect(page.getByRole("heading", { name: "发现活动" })).toBeVisible();
});

test("language switching localizes the shell and preserves the route", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.locator("#language-locale").selectOption("fr");
  await expect(page).toHaveURL("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Découvrir les activités" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Elumi360");
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
  await expect(page.locator('meta[name="description"]').last()).toHaveAttribute(
    "content",
    "Cours, camps et activités pour les familles.",
  );
  await expect(
    page.getByRole("main").getByText("Découvrez les fournisseurs actifs"),
  ).toBeVisible();
});

test("Chinese locale renders the public journey", async ({ page }) => {
  await page.goto("/");
  await page.locator("#language-locale").selectOption("zh");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
  await expect(
    page.getByRole("heading", { name: "为家人找到合适的活动。" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "探索服务机构" }).first().click();
  await expect(page).toHaveURL("/discover");
  await expect(page.getByRole("heading", { name: "发现活动" })).toBeVisible();
  await page.goto("/providers");
  await expect(
    page.getByRole("heading", { name: "服务机构目录", level: 1 }),
  ).toBeVisible();
  await expect(page.getByLabel("类别")).toBeVisible();
  await expect(page.getByLabel("地点")).toBeVisible();
  await page.goto("/providers/alpha-claims-provider");
  await expect(
    page.getByRole("link", { name: "认领此服务机构" }),
  ).toBeVisible();
});

test("TASK-022 Chinese profile search and public profile fields remain discoverable", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#language-locale").selectOption("zh");
  await page.getByRole("link", { name: "探索服务机构" }).first().click();
  await page.goto("/providers?q=%E6%9E%AB%E5%8F%B6&category=&locality=");
  await expect(
    page.getByRole("link", { name: /枫叶艺术工作室/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: /枫叶艺术工作室/ }).click();
  await expect(
    page.getByRole("heading", { name: "枫叶艺术工作室" }),
  ).toBeVisible();
  await expect(page.getByText("公开联系方式")).toBeVisible();
  await expect(page.getByRole("link", { name: /Instagram/ })).toHaveAttribute(
    "href",
    "https://example.com/maple-instagram",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);
});

test("directory search, detail navigation, and mobile navigation remain usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const directoryLink = page
    .getByRole("navigation", { name: "Primary navigation" })
    .getByRole("link", { name: "Providers", exact: true });
  await expect(directoryLink).toBeVisible();
  await directoryLink.click();
  await expect(page).toHaveURL("/providers");
  await page.goto("/providers");
  await expect(page.getByLabel("Category")).toBeVisible();
  await expect(page.getByLabel("Location")).toBeVisible();
  await page.getByLabel("Search providers").fill("Alpha");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/\/providers\?q=Alpha&category=&locality=$/);
  await expect(
    page.getByRole("link", { name: /Alpha Claims Provider/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Alpha Claims Provider/ }).click();
  await expect(page).toHaveURL("/providers/alpha-claims-provider");
  await expect(
    page.getByRole("link", { name: "Claim this provider" }),
  ).toHaveAttribute(
    "href",
    "/provider/sign-in?next=%2Fprovider%2Fclaims%3Fprovider%3Daaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  );
  await page.getByRole("button", { name: "Open menu" }).click();
  await directoryLink.click();
  await expect(page).toHaveURL("/providers");
});

test("TASK-020 demo catalog supports representative stable searches", async ({
  page,
}) => {
  for (const viewport of [375, 1440]) {
    await page.setViewportSize({ width: viewport, height: 800 });
    await page.goto("/providers?q=Maple&category=&locality=");
    await expect(
      page.getByRole("link", { name: /Maple Arts Studio/ }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("link", { name: /Maple Arts Studio/ })
        .getByText("Toronto"),
    ).toBeVisible();
  }

  await page.goto("/providers?category=Sports&locality=North%20York");
  await expect(
    page.getByRole("link", { name: /North Star Sports/ }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("link", { name: /North Star Sports/ })
      .getByText("North York"),
  ).toBeVisible();

  await page.goto(
    "/providers?q=%E6%9C%BA%E5%99%A8%E4%BA%BA&category=&locality=",
  );
  await expect(
    page.getByRole("link", { name: /Riverstone Robotics/ }),
  ).toBeVisible();
});

test("foundation routes preserve shell and keyboard navigation", async ({
  page,
}) => {
  for (const route of [
    "/sign-in",
    "/sign-up",
    "/sign-up/check-email",
    "/auth/error",
  ]) {
    await page.goto(route);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Primary navigation" }),
    ).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  }

  await page.goto("/sign-in");
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page).toHaveURL("/auth/recovery");
  await expect(
    page.getByRole("heading", { name: "Recover your account" }),
  ).toBeVisible();
  await page.goto("/sign-in");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveAttribute("href", "/");
  await page.getByRole("link", { name: "Family sign-in" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByRole("link", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/sign-up$/);
});

test("dark preference keeps semantic supporting and brand text readable", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/sign-in");

  await expect(page.locator(".text-accent").first()).toBeVisible();
  await expect(page.locator(".text-muted").first()).toBeVisible();
  expect(
    await page
      .locator(".text-accent")
      .first()
      .evaluate((element) => getComputedStyle(element).color),
  ).toBe("rgb(45, 212, 191)");
  expect(
    await page
      .locator(".text-muted")
      .first()
      .evaluate((element) => getComputedStyle(element).color),
  ).toBe("rgb(148, 163, 184)");
});

test("protected foundation routes keep their safe redirect behavior", async ({
  page,
}) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount$/);

  await page.goto("/account/profile");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount%2Fprofile$/);

  await page.goto(
    "/account/provider-claims?provider=123e4567-e89b-12d3-a456-426614174000",
  );
  await expect(page).toHaveURL(
    /\/provider\/sign-in\?next=%2Fprovider%2Fclaims(?:%3Fprovider%3D.*)?$/,
  );

  await page.goto("/admin/operations");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fadmin%2Foperations$/);
});

test("health endpoint is healthy", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  await expect(response).toBeOK();
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(await response.json()).toEqual({
    status: "ok",
    service: "elumi360-web",
  });
});

test("responses include the alpha security headers", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();

  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toBe(
    "camera=(), microphone=(), geolocation=(self)",
  );
});

test("public provider directory is browseable and hides unavailable providers", async ({
  page,
}) => {
  const directoryResponse = await page.goto("/providers");
  expect(directoryResponse?.ok()).toBeTruthy();
  await expect(
    page.getByRole("heading", { name: "Provider directory", level: 1 }),
  ).toBeVisible();
  await expect(page.getByLabel("Search providers")).toBeVisible();

  const unavailableResponse = await page.goto("/providers/not-a-provider");
  expect(unavailableResponse?.ok()).toBeTruthy();
  await expect(
    page.getByRole("heading", { name: "Provider not found." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to provider directory" }),
  ).toHaveAttribute("href", "/providers");

  const unrelatedResponse = await page.goto("/does-not-exist");
  expect(unrelatedResponse?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: "Home" }),
  ).toHaveAttribute("href", "/");
});

test("public unavailable Provider pages expose no claim data or action", async ({
  page,
}) => {
  await page.goto("/providers/not-a-provider");
  await expect(
    page.getByRole("heading", { name: "Provider not found." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Claim this provider" }),
  ).toHaveCount(0);
  await expect(page.getByText("Pending provider claims")).toHaveCount(0);
});

test("anonymous users see the safe claim sign-in CTA on an active Provider", async ({
  page,
}) => {
  const response = await page.goto("/providers/alpha-claims-provider");
  expect(response?.ok()).toBeTruthy();
  await expect(
    page.getByRole("heading", { name: "Alpha Claims Provider" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Claim this provider" }),
  ).toHaveAttribute(
    "href",
    "/provider/sign-in?next=%2Fprovider%2Fclaims%3Fprovider%3Daaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  );
});
