import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("mobile signup returns to the selected session and confirms a free booking", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/providers/north-star-sports");
  const entry = page.getByRole("link", { name: "Enroll", exact: true }).first();
  const target = await entry.getAttribute("href");
  expect(target).toMatch(/^\/enroll\/[a-f0-9-]+$/);
  await entry.click();
  await expect(page).toHaveURL("/sign-in?next=" + encodeURIComponent(target!));
  await page
    .locator("form")
    .getByRole("link", { name: "Create account" })
    .click();
  await expect(page).toHaveURL("/sign-up?next=" + encodeURIComponent(target!));
  await page
    .getByLabel("Email")
    .fill("journey-" + randomUUID() + "@example.org");
  const password = randomUUID();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(target!);
  await expect(
    page.getByRole("heading", { name: "Free workshop" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Review enrollment" }).click();
  await expect(page.getByText(/No reservation or charge/)).toHaveCount(0);
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByRole("button", { name: "Review enrollment" }).click();
  await page.getByRole("button", { name: "Confirm free enrollment" }).click();
  await expect(
    page.getByRole("heading", { name: "Enrollment confirmed" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await expect(
    page.getByRole("link", { name: "View enrollment" }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "View existing enrollment" }).click();
  await expect(page).toHaveURL(/\/account\/enrollments#order-/);
  await page.reload();
  const order = page.locator("li[id^=order-]");
  await expect(order).toHaveCount(1);
  await expect(order).toContainText("Confirmed");
  await order.getByRole("button", { name: "Cancel", exact: true }).click();
  await order.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(order).toContainText("Cancelled");
  await page.goto("/providers/maple-arts-studio");
  await entry.click();
  await expect(
    page.getByRole("heading", { name: "Paid workshop" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Review enrollment" }).click();
  await expect(page.getByText(/No order or hold was created/)).toBeVisible();
  await page
    .getByRole("link", { name: "Contact provider", exact: true })
    .click();
  const subject = "Workshop availability";
  await page.locator("#inquiry-subject").fill(subject);
  await page
    .locator("#inquiry-message")
    .fill("Can you confirm the dates for the workshop?");
  await page.getByRole("button", { name: "Send Inquiry" }).click();
  await expect(page.getByText(/Inquiry sent!/)).toBeVisible();
  await page.goto("/account/inquiries");
  await expect(page.getByText(subject).first()).toBeVisible();
  await page.goto("/account/enrollments");
  await expect(order).toHaveCount(1);
});
