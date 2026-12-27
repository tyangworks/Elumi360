import "server-only";

import { randomUUID } from "node:crypto";
import { serverEnv } from "@/config/env/server";
import { getSupabasePublicConfig } from "@/config/env/public";
import type { CheckoutRequest, CheckoutResult, PaymentAdapter } from "./types";

/**
 * Local/test Stripe Connect payment simulator.
 * Allows the full checkout -> platform fee -> provider payout ledger flow
 * without requiring external Stripe API keys.
 */
export class MockPaymentAdapter implements PaymentAdapter {
  readonly mode = "mock" as const;

  async createCheckoutSession(
    request: CheckoutRequest,
  ): Promise<CheckoutResult> {
    const suffix = randomUUID().replace(/-/g, "").slice(0, 16);
    return {
      mode: "mock",
      checkoutSessionId: `cs_mock_${suffix}`,
      paymentIntentId: `pi_mock_${suffix}`,
      redirectUrl: null,
      immediatelyPaid: request.subtotalCents === 0,
    };
  }
}

/**
 * Stripe Connect direct charges with the connected account paying processing fees.
 * Activated only when STRIPE_SECRET_KEY is configured in the server environment.
 * Uses Stripe's REST API directly so no extra third-party SDK bundle is needed.
 */
export class StripeConnectAdapter implements PaymentAdapter {
  readonly mode = "stripe_connect" as const;

  constructor(private readonly secretKey: string) {}

  async createCheckoutSession(
    request: CheckoutRequest,
  ): Promise<CheckoutResult> {
    if (
      !request.connectedAccountId ||
      !/^acct_[a-zA-Z0-9]+$/.test(request.connectedAccountId)
    ) {
      throw new Error("Provider Stripe Connect account is not configured.");
    }

    const body = new URLSearchParams({
      mode: "payment",
      success_url: request.successUrl,
      cancel_url: request.cancelUrl,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": request.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(request.subtotalCents),
      "line_items[0][price_data][product_data][name]": request.title,
      "metadata[enrollment_id]": request.enrollmentId,
      "metadata[provider_id]": request.providerId,
    });

    if (
      !Number.isSafeInteger(request.platformFeeCents) ||
      request.platformFeeCents < 0 ||
      request.platformFeeCents > request.subtotalCents
    ) {
      throw new Error("Invalid order fee.");
    }
    if (request.platformFeeCents > 0) {
      body.set(
        "payment_intent_data[application_fee_amount]",
        String(request.platformFeeCents),
      );
    }
    if (request.customerEmail) {
      body.set("customer_email", request.customerEmail);
    }

    const accountResponse = await fetch(
      `https://api.stripe.com/v1/accounts/${request.connectedAccountId}`,
      {
        headers: { Authorization: `Bearer ${this.secretKey}` },
        cache: "no-store",
      },
    );
    if (!accountResponse.ok)
      throw new Error("Unable to verify provider account.");
    const account = (await accountResponse.json()) as {
      id?: string;
      charges_enabled?: boolean;
      payouts_enabled?: boolean;
      controller?: { fees?: { payer?: string } };
    };
    if (
      account.id !== request.connectedAccountId ||
      account.charges_enabled !== true ||
      account.payouts_enabled !== true ||
      account.controller?.fees?.payer !== "account"
    ) {
      throw new Error("Provider account is not eligible for direct charges.");
    }
    const response = await fetch(
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          "Stripe-Account": request.connectedAccountId,
          "Idempotency-Key": `enrollment-${request.enrollmentId}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      },
    );

    if (!response.ok) {
      throw new Error("Unable to create Stripe Connect checkout session.");
    }

    const session = (await response.json()) as {
      id: string;
      url?: string | null;
      payment_intent?: string | null;
    };

    return {
      mode: "stripe_connect",
      checkoutSessionId: session.id,
      paymentIntentId: session.payment_intent ?? "",
      redirectUrl: session.url ?? null,
      immediatelyPaid: false,
    };
  }
}

export function isStripeConfigured(): boolean {
  return Boolean(serverEnv.stripeSecretKey);
}

export function canSimulatePayments(): boolean {
  const localHosts = ["localhost", "127.0.0.1", "[::1]"];
  return (
    !isStripeConfigured() &&
    (serverEnv.environment === "local" || serverEnv.environment === "test") &&
    localHosts.includes(serverEnv.baseUrl.hostname) &&
    localHosts.includes(new URL(getSupabasePublicConfig().url).hostname)
  );
}

export function getPaymentAdapter(): PaymentAdapter | null {
  const secretKey = serverEnv.stripeSecretKey;
  if (secretKey) {
    return new StripeConnectAdapter(secretKey);
  }
  return canSimulatePayments() ? new MockPaymentAdapter() : null;
}
