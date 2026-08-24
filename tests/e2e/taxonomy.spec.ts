import { expect, test } from "@playwright/test";

test("public category browse is truthful and bilingual on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const response = await page.goto("/categories");
  expect(response?.ok()).toBeTruthy();
  await expect(
    page.getByRole("heading", { name: "Browse by category" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Sports/ })).toHaveAttribute(
    "href",
    "/categories/sports",
  );
  await page.goto("/categories/sports");
  await expect(page.getByText("North Star Sports")).toBeVisible();
  await expect(page).toHaveTitle(/Sports \| Browse by category \| Elumi360/);
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
  await page.goto("/categories");
  await page.locator("#language-locale").selectOption("zh");
  await expect(page.locator("html")).toHaveAttribute("lang", "zh");
  await expect(page.getByRole("heading", { name: "按分类浏览" })).toBeVisible();
  await page.goto("/categories/sports");
  await expect(page).toHaveTitle(/体育 \| 按分类浏览 \| Elumi360/);
});

test("anonymous taxonomy administration keeps its safe auth boundary", async ({
  page,
}) => {
  await page.goto("/admin/taxonomy");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fadmin%2Ftaxonomy$/);
});
