import { beforeEach, expect, it, vi } from "vitest";
import {
  confirmMockPaymentAction,
  createEnrollmentAction,
  startMockConnectOnboardingAction,
} from "./actions";

const deps = vi.hoisted(() => ({
  client: vi.fn(),
  rpc: vi.fn(),
  adapter: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/auth/server", () => ({
  requireVerifiedAuthClaims: async () => ({ sub: "family" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: deps.client,
}));
vi.mock("@/modules/payments/adapter", () => ({
  getPaymentAdapter: deps.adapter,
  canSimulatePayments: () => false,
}));

beforeEach(() => {
  vi.resetAllMocks();
  deps.client.mockResolvedValue({ rpc: deps.rpc });
  deps.adapter.mockReturnValue(null);
});

it("rejects direct simulation actions before any database writes", async () => {
  for (const adapter of [null, { mode: "stripe_connect" }]) {
    deps.adapter.mockReturnValue(adapter);
    expect(await confirmMockPaymentAction("order")).toEqual({
      ok: false,
      error: "simulation_disabled",
    });
    expect(await startMockConnectOnboardingAction("provider")).toEqual({
      ok: false,
      error: "simulation_disabled",
    });
  }
  expect(deps.client).not.toHaveBeenCalled();
});

function form() {
  const input = new FormData();
  input.set("occurrence_id", "751ac60e-37f9-46bf-92d7-7b2fc76a76a1");
  input.set("review_id", "a307ecf0-7212-45c1-95c9-95197005e49e");
  input.set("unit_cents", "0");
  input.set("currency", "CAD");
  input.set("starts_at", "2027-02-03T12:00:00+00:00");
  input.set("ends_at", "2027-02-03T13:00:00+00:00");
  input.set("waitlist", "no");
  return input;
}

it("preserves free enrollment without a payment adapter", async () => {
  deps.rpc.mockResolvedValue({
    data: { id: "free", status: "confirmed", subtotal_cents: 0 },
  });
  expect(await createEnrollmentAction(form())).toMatchObject({
    ok: true,
    status: "confirmed",
  });
  expect(deps.rpc).toHaveBeenCalledWith(
    "submit_reviewed_enrollment",
    expect.objectContaining({
      p_waitlist: false,
      p_unit: 0,
      p_currency: "CAD",
    }),
  );
});

it.each(["cancelled", "refunded"])(
  "does not show a %s order as confirmed on retry",
  async (status) => {
    deps.rpc.mockResolvedValue({ data: { id: "previous", status } });
    expect(await createEnrollmentAction(form())).toEqual({
      ok: false,
      error: "review_changed",
    });
  },
);

it("requires a review before creating an order", async () => {
  const input = form();
  input.delete("review_id");
  expect(await createEnrollmentAction(input)).toMatchObject({
    ok: false,
    error: "invalid_input",
  });
  expect(deps.rpc).not.toHaveBeenCalled();
});

it("distinguishes an existing hold from successful checkout", async () => {
  deps.rpc.mockResolvedValue({
    data: { id: "held", status: "pending_payment", subtotal_cents: 3998 },
  });
  for (const adapter of [
    null,
    {
      mode: "stripe_connect",
      createCheckoutSession: vi.fn().mockRejectedValue(new Error("offline")),
    },
  ]) {
    deps.adapter.mockReturnValue(adapter);
    expect(await createEnrollmentAction(form())).toMatchObject({
      ok: false,
      enrollmentId: "held",
      error: "checkout_unavailable",
    });
  }
});
