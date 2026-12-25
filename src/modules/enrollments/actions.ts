"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getPaymentAdapter } from "@/modules/payments/adapter";
import { normalizeCurrency } from "@/modules/payments/commission";
import { enrollmentHoldSchema } from "./types";

export async function createEnrollmentAction(
  formData: FormData,
): Promise<{
  ok: boolean;
  enrollmentId?: string;
  status?: string;
  redirectUrl?: string | null;
  error?: string;
}> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = enrollmentHoldSchema.safeParse({
    occurrence_id: formData.get("occurrence_id"),
    child_id: formData.get("child_id") ?? "",
    quantity: formData.get("quantity") ?? "1",
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const adapter = getPaymentAdapter();
  const client = await createSupabaseServerClient();
  const rpcClient = client as unknown as EnrollmentRpcClient;

  const { data: enrollment, error } = await rpcClient.rpc(
    "create_enrollment_hold",
    {
      p_occurrence_id: parsed.data.occurrence_id,
      p_child_id: parsed.data.child_id,
      p_quantity: parsed.data.quantity,
      p_notes: parsed.data.notes,
      p_payment_mode: adapter.mode,
    },
  );

  if (error || !enrollment) {
    return { ok: false, error: "enrollment_failed" };
  }

  let redirectUrl: string | null = null;
  if (enrollment.status === "pending_payment" && enrollment.subtotal_cents > 0) {
    try {
      const checkout = await adapter.createCheckoutSession({
        enrollmentId: enrollment.id,
        providerId: enrollment.provider_id,
        subtotalCents: enrollment.subtotal_cents,
        platformFeeCents: enrollment.platform_fee_cents,
        currency: normalizeCurrency(enrollment.currency),
        title: "Elumi360 Program Enrollment",
        successUrl: "/account/enrollments?payment=success",
        cancelUrl: "/account/enrollments?payment=cancelled",
        customerEmail: claims.email ?? null,
      });
      redirectUrl = checkout.redirectUrl;
    } catch {
      redirectUrl = null;
    }
  }

  revalidatePath("/account/enrollments");
  revalidatePath(`/provider/${enrollment.provider_id}/enrollments`);
  return {
    ok: true,
    enrollmentId: enrollment.id,
    status: enrollment.status,
    redirectUrl,
  };
}

export async function confirmMockPaymentAction(
  enrollmentId: string,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !enrollmentId) return { ok: false, error: "unauthorized" };

  const adapter = getPaymentAdapter();
  const checkout = await adapter.createCheckoutSession({
    enrollmentId,
    providerId: "",
    subtotalCents: 100,
    platformFeeCents: 10,
    currency: "CAD",
    title: "Elumi360 Enrollment",
    successUrl: "/account/enrollments",
    cancelUrl: "/account/enrollments",
  });

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as EnrollmentRpcClient).rpc(
    "confirm_enrollment_payment",
    {
      p_enrollment_id: enrollmentId,
      p_payment_intent_id: checkout.paymentIntentId,
      p_checkout_session_id: checkout.checkoutSessionId,
    },
  );

  if (error) return { ok: false, error: "payment_confirm_failed" };
  revalidatePath("/account/enrollments");
  revalidatePath("/account/notifications");
  return { ok: true };
}

export async function cancelEnrollmentAction(
  enrollmentId: string,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !enrollmentId) return { ok: false, error: "unauthorized" };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as EnrollmentRpcClient).rpc(
    "cancel_enrollment",
    { p_enrollment_id: enrollmentId },
  );

  if (error) return { ok: false, error: "cancel_failed" };
  revalidatePath("/account/enrollments");
  revalidatePath("/account/notifications");
  return { ok: true };
}

export async function startMockConnectOnboardingAction(
  providerId: string,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !providerId) return { ok: false, error: "unauthorized" };

  const client = await createSupabaseServerClient();
  const { error } = await (
    client as unknown as PaymentAccountUpsertClient
  )
    .from("provider_payment_accounts")
    .upsert({
      provider_id: providerId,
      stripe_connect_account_id: `acct_mock_${providerId.replace(/-/g, "").slice(0, 14)}`,
      onboarding_status: "active",
      charges_enabled: true,
      payouts_enabled: true,
      platform_fee_bps: 1000,
      currency: "CAD",
    });

  if (error) return { ok: false, error: "onboarding_failed" };
  revalidatePath(`/provider/${providerId}/payments`);
  return { ok: true };
}

type EnrollmentRpcClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{
    data: {
      id: string;
      provider_id: string;
      status: string;
      subtotal_cents: number;
      platform_fee_cents: number;
      currency: string;
    } | null;
    error: unknown;
  }>;
};

type PaymentAccountUpsertClient = {
  from: (table: string) => {
    upsert: (values: Record<string, unknown>) => Promise<{ error: unknown }>;
  };
};
