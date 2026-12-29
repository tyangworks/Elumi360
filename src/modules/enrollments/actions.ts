"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import {
  canSimulatePayments,
  getPaymentAdapter,
} from "@/modules/payments/adapter";
import { normalizeCurrency } from "@/modules/payments/commission";
import { planSchema } from "../programs/offer";
import { enrollmentHoldSchema } from "./types";

export async function createEnrollmentAction(formData: FormData): Promise<{
  ok: boolean;
  enrollmentId?: string;
  status?: string;

  error?: string;
}> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = enrollmentHoldSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const review = parsed.data;
  const client = await createSupabaseServerClient();
  if (formData.has("rules_version")) {
    const { data, error } = await client.rpc("booking_terms", {
      p_slot: review.occurrence_id,
    });
    if (
      error ||
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      (data.revision ?? "") !== formData.get("rules_version")
    )
      return { ok: false, error: "review_changed" };
  }
  let series;
  if (formData.has("series")) {
    try {
      series = planSchema.parse(JSON.parse(String(formData.get("series"))));
    } catch {
      return { ok: false, error: "invalid_input" };
    }
    if (!review.child_id || review.quantity !== 1 || review.unit_cents !== 0)
      return { ok: false, error: "invalid_input" };
  }
  const { data: enrollment, error } = series
    ? await client.rpc("book_course_series", {
        p_slot: review.occurrence_id,
        p_review: review.review_id,
        p_child: review.child_id!,
        p_notes: review.notes ?? "",
        p_plan: series,
      })
    : await client.rpc("submit_reviewed_enrollment", {
        p_occurrence: review.occurrence_id,
        p_review: review.review_id,
        p_quantity: review.quantity,
        p_child: review.child_id ?? "",
        p_notes: review.notes ?? "",
        p_start: review.starts_at,
        p_end: review.ends_at,
        p_currency: review.currency,
        p_unit: review.unit_cents,
        p_waitlist: review.waitlist === "yes",
      });
  if (error || !enrollment)
    return {
      ok: false,
      error:
        error?.code === "P0023" || error?.code === "P0024"
          ? "pack_blocked"
          : error?.code === "P0022"
            ? "empty_pack"
            : error?.code === "23P01"
              ? "conflict"
              : error?.code === "23505"
                ? "duplicate_child"
                : error?.code === "P0001"
                  ? "review_changed"
                  : error?.code === "P0002"
                    ? "checkout_unavailable"
                    : "enrollment_failed",
    };
  revalidatePath("/account/family");
  revalidatePath("/account/enrollments");
  revalidatePath("/account/notifications");
  revalidatePath(`/provider/${enrollment.provider_id}/enrollments`);
  if (enrollment.status === "pending_payment")
    return {
      ok: false,
      error: "checkout_unavailable",
      enrollmentId: enrollment.id,
      status: enrollment.status,
    };
  if (enrollment.status !== "confirmed" && enrollment.status !== "waitlisted")
    return { ok: false, error: "review_changed" };
  return { ok: true, enrollmentId: enrollment.id, status: enrollment.status };
}
export async function confirmMockPaymentAction(
  enrollmentId: string,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !enrollmentId) return { ok: false, error: "unauthorized" };

  const adapter = getPaymentAdapter();
  if (adapter?.mode !== "mock")
    return { ok: false, error: "simulation_disabled" };
  const client = await createSupabaseServerClient();
  const { data: order, error: readError } = await client
    .from("enrollments")
    .select("provider_id,subtotal_cents,platform_fee_cents,currency")
    .eq("id", enrollmentId)
    .eq("family_profile_id", claims.sub)
    .eq("payment_mode", "mock")
    .eq("status", "pending_payment")
    .maybeSingle();
  if (readError || !order)
    return { ok: false, error: "payment_confirm_failed" };
  const checkout = await adapter.createCheckoutSession({
    enrollmentId,
    providerId: order.provider_id,
    subtotalCents: order.subtotal_cents,
    platformFeeCents: order.platform_fee_cents,
    currency: normalizeCurrency(order.currency),
    title: "Elumi360 Enrollment",
    successUrl: "/account/enrollments",
    cancelUrl: "/account/enrollments",
  });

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
  const { data: cancelled, error } = await client.rpc("cancel_enrollment", {
    p_enrollment_id: enrollmentId,
  });

  if (error || !cancelled)
    return {
      ok: false,
      error: error?.code === "P0025" ? "policy" : "cancel_failed",
    };
  revalidatePath("/account/family");
  revalidatePath(`/provider/${cancelled.provider_id}/enrollments`);
  revalidatePath(`/provider/${cancelled.provider_id}/inventory`);
  revalidatePath("/account/enrollments");
  revalidatePath("/account/notifications");
  return { ok: true };
}

export async function startMockConnectOnboardingAction(
  providerId: string,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !providerId) return { ok: false, error: "unauthorized" };
  if (!canSimulatePayments())
    return { ok: false, error: "simulation_disabled" };

  const client = await createSupabaseServerClient();
  const { error } = await client.from("provider_payment_accounts").insert({
    provider_id: providerId,
    stripe_connect_account_id: `acct_mock_${providerId.replace(/-/g, "").slice(0, 14)}`,
    onboarding_status: "active",
    charges_enabled: true,
    payouts_enabled: true,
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
