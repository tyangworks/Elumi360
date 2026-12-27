import { afterEach, expect, it, vi } from "vitest";
import { getPaymentAdapter, StripeConnectAdapter } from "./adapter";
import { computeCommissionSplit } from "./commission";

const config = vi.hoisted(() => ({
  environment: "local",
  baseUrl: new URL("http://localhost:3100"),
  url: "http://127.0.0.1:54321",
  stripeSecretKey: "",
}));
vi.mock("server-only", () => ({}));
vi.mock("@/config/env/server", () => ({ serverEnv: config }));
vi.mock("@/config/env/public", () => ({
  getSupabasePublicConfig: () => config,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  config.environment = "local";
  config.url = "http://127.0.0.1:54321";
  config.stripeSecretKey = "";
});

it.each(["preview", "staging", "production"])(
  "does not simulate payments in %s",
  (environment) => {
    config.environment = environment;
    expect(getPaymentAdapter()).toBeNull();
  },
);

it("permits simulation only with local data and no Stripe key", () => {
  expect(getPaymentAdapter()?.mode).toBe("mock");
  config.url = "https://project.example.org";
  expect(getPaymentAdapter()).toBeNull();
  config.stripeSecretKey = "test-only";
  expect(getPaymentAdapter()?.mode).toBe("stripe_connect");
});

it.each([
  [0, 0],
  [1000, 399],
])("preserves the order fee at %i bps", async (platformFeeBps, expected) => {
  const split = computeCommissionSplit({
    unitPriceCents: 1999,
    quantity: 2,
    platformFeeBps,
  });
  expect(split.platformFeeCents).toBe(expected);
  expect(split.providerPayoutCents).toBe(3998 - expected);
  const send = vi.fn(async (url: string, init: RequestInit) => {
    if (url === "https://api.stripe.com/v1/accounts/acct_fixture")
      return Response.json({
        id: "acct_fixture",
        charges_enabled: true,
        payouts_enabled: true,
        controller: { fees: { payer: "account" } },
      });
    expect(url).toBe("https://api.stripe.com/v1/checkout/sessions");
    expect(init.headers).toMatchObject({
      "Stripe-Account": "acct_fixture",
      "Idempotency-Key": "enrollment-order",
    });
    const body = init.body as URLSearchParams;
    expect(body.get("payment_intent_data[application_fee_amount]")).toBe(
      expected ? String(expected) : null,
    );
    expect(body.has("payment_intent_data[transfer_data][destination]")).toBe(
      false,
    );
    expect(body.get("line_items[0][price_data][unit_amount]")).toBe("3998");
    return Response.json({
      id: "fixture",
      url: "https://example.org/checkout",
    });
  });
  vi.stubGlobal("fetch", send);
  await new StripeConnectAdapter("test-only").createCheckoutSession({
    ...split,
    enrollmentId: "order",
    providerId: "provider",
    connectedAccountId: "acct_fixture",
    title: "Class",
    successUrl: "https://example.org/ok",
    cancelUrl: "https://example.org/cancel",
  });
  expect(send).toHaveBeenCalledTimes(2);
});

it.each(["application", undefined])(
  "blocks checkout for fee payer %s",
  async (payer) => {
    const send = vi.fn().mockResolvedValue(
      Response.json({
        id: "acct_fixture",
        charges_enabled: true,
        payouts_enabled: true,
        controller: { fees: { payer } },
      }),
    );
    vi.stubGlobal("fetch", send);
    await expect(
      new StripeConnectAdapter("test-only").createCheckoutSession({
        enrollmentId: "order",
        providerId: "merchant",
        connectedAccountId: "acct_fixture",
        subtotalCents: 1000,
        platformFeeCents: 0,
        currency: "CAD",
        title: "Test",
        successUrl: "https://example.org/ok",
        cancelUrl: "https://example.org/cancel",
      }),
    ).rejects.toThrow("not eligible");
    expect(send).toHaveBeenCalledOnce();
  },
);
