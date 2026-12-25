export type CurrencyCode = "CAD" | "USD";

export type PaymentMode = "free" | "mock" | "stripe_connect";

export type OnboardingStatus =
  | "not_connected"
  | "pending"
  | "active"
  | "restricted";

export type CommissionSplit = Readonly<{
  unitPriceCents: number;
  quantity: number;
  subtotalCents: number;
  platformFeeBps: number;
  platformFeeCents: number;
  providerPayoutCents: number;
  currency: CurrencyCode;
}>;

export type CheckoutRequest = Readonly<{
  enrollmentId: string;
  providerId: string;
  connectedAccountId?: string | null;
  subtotalCents: number;
  platformFeeCents: number;
  currency: CurrencyCode;
  title: string;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string | null;
}>;

export type CheckoutResult = Readonly<{
  mode: PaymentMode;
  checkoutSessionId: string;
  paymentIntentId: string;
  redirectUrl: string | null;
  immediatelyPaid: boolean;
}>;

export interface PaymentAdapter {
  readonly mode: PaymentMode;
  createCheckoutSession(request: CheckoutRequest): Promise<CheckoutResult>;
}

export type ProviderPaymentAccount = Readonly<{
  provider_id: string;
  stripe_connect_account_id: string | null;
  onboarding_status: OnboardingStatus;
  charges_enabled: boolean;
  payouts_enabled: boolean;
  platform_fee_bps: number;
  currency: string;
  created_at: string;
  updated_at: string;
}>;

export type PaymentLedgerSummary = Readonly<{
  grossCents: number;
  platformFeeCents: number;
  providerPayoutCents: number;
  refundedCents: number;
  chargeCount: number;
  refundCount: number;
  currency: string;
}>;
