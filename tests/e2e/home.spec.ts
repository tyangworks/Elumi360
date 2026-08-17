import { expect, test } from "@playwright/test";

test("home page loads with foundation content", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.ok()).toBeTruthy();
  await expect(page.getByRole("heading", { name: "Elumi360" })).toBeVisible();
});

test("health endpoint is healthy", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  await expect(response).toBeOK();
  expect(await response.json()).toEqual({
    status: "ok",
    service: "elumi360-web",
  });
});
