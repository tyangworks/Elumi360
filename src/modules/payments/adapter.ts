import "server-only";

import { randomUUID } from "node:crypto";
import { serverEnv } from "@/config/env/server";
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
 * Production Stripe Connect (Destination Charges) adapter.
 * Activated only when STRIPE_SECRET_KEY is configured in the server environment.
 * Uses Stripe's REST API directly so no extra third-party SDK bundle is needed.
 */
export class StripeConnectAdapter implements PaymentAdapter {
  readonly mode = "stripe_connect" as const;

  constructor(private readonly secretKey: string) {}

  async createCheckoutSession(
    request: CheckoutRequest,
  ): Promise<CheckoutResult> {
    if (!request.connectedAccountId) {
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
      "payment_intent_data[application_fee_amount]": String(
        request.platformFeeCents,
      ),
      "payment_intent_data[transfer_data][destination]":
        request.connectedAccountId,
      "metadata[enrollment_id]": request.enrollmentId,
      "metadata[provider_id]": request.providerId,
    });

    if (request.customerEmail) {
      body.set("customer_email", request.customerEmail);
    }

    const response = await fetch(
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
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

export function getPaymentAdapter(): PaymentAdapter {
  const secretKey = serverEnv.stripeSecretKey;
  if (secretKey) {
    return new StripeConnectAdapter(secretKey);
  }
  return new MockPaymentAdapter();
}
