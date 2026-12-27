import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FamilyEnrollmentsPage from "./page";

const loadOrders = vi.hoisted(() => vi.fn());
vi.mock("@/modules/inquiries/actions", () => ({
  markNotificationReadAction: vi.fn(),
}));
vi.mock("@/modules/enrollments/server", () => ({
  getFamilyEnrollments: loadOrders,
}));
vi.mock("@/modules/auth/server", () => ({
  requireVerifiedAuthClaims: async () => ({ sub: "parent" }),
}));
vi.mock("@/lib/i18n/server", () => ({
  getRequestMessages: async () => ({ locale: "en" }),
}));
vi.mock("@/modules/enrollments/components/enrollment-actions", () => ({
  EnrollmentActions: () => <button>Cancel</button>,
}));
afterEach(cleanup);

async function show(
  occurrence_status: string | undefined,
  status = "confirmed",
  subtotal_cents = 0,
) {
  loadOrders.mockResolvedValue({
    enrollments: [
      {
        id: "one",
        provider_slug: "studio",
        quantity: 1,
        status,
        occurrence_status,
        subtotal_cents,
        currency: "CAD",
        ends_at: occurrence_status ? "2099-01-01T12:00:00Z" : undefined,
      },
    ],
  });
  render(await FamilyEnrollmentsPage());
}
it("offers post-class review for ended confirmed bookings", async () => {
  await show("completed");
  expect(screen.getByText("Review provider")).toHaveAttribute(
    "href",
    "/providers/studio#provider-reviews",
  );
  expect(screen.queryByText("Cancel")).toBeNull();
});
it.each([
  ["completed", "waitlisted", 0],
  ["cancelled", "confirmed", 0],
  [undefined, "confirmed", 0],
  ["scheduled", "confirmed", 100],
] as const)("guards actions for %s %s %i", async (slot, status, price) => {
  await show(slot, status, price);
  expect(screen.queryByText("Review provider")).toBeNull();
  expect(screen.queryByText("Cancel")).toBeNull();
  expect(screen.getByText("Contact provider")).toBeVisible();
});
it("guides families to confirm missing access information", async () => {
  await show("scheduled");
  expect(screen.getByText(/online access details/)).toBeVisible();
  expect(screen.getByText("Cancel")).toBeVisible();
});
