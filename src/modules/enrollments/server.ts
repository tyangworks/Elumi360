import { rulesSchema } from "../learning/rules";
import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

export async function getProviderCommissionBps(providerId: string) {
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("provider_commission_bps", {
    p_provider: providerId,
  });
  return error ? null : data;
}
import type {
  PaymentLedgerSummary,
  ProviderPaymentAccount,
} from "@/modules/payments/types";
import type { EnrollmentRecord, PaymentRecord } from "./types";

const SELECT_ENROLLMENT =
  "id,family_profile_id,child_id,provider_id,program_id,session_id,occurrence_id,status,quantity,unit_price_cents,subtotal_cents,platform_fee_cents,provider_payout_cents,currency,payment_mode,payment_intent_id,checkout_session_id,notes,confirmed_at,cancelled_at,created_at,updated_at,booking_rules,providers(name,slug),programs(title_en,title_zh),sessions(title_en,title_zh),family_children(display_name),occurrences(starts_at,ends_at,timezone,status,session_locations(locations(name,address_line1,city)))";

function mapEnrollmentRow(row: RawEnrollmentRow): EnrollmentRecord {
  return {
    id: row.id,
    family_profile_id: row.family_profile_id,
    child_id: row.child_id,
    provider_id: row.provider_id,
    program_id: row.program_id,
    session_id: row.session_id,
    occurrence_id: row.occurrence_id,
    status: row.status as EnrollmentRecord["status"],
    quantity: row.quantity,
    unit_price_cents: row.unit_price_cents,
    subtotal_cents: row.subtotal_cents,
    platform_fee_cents: row.platform_fee_cents,
    provider_payout_cents: row.provider_payout_cents,
    currency: row.currency,
    payment_mode: row.payment_mode as EnrollmentRecord["payment_mode"],
    payment_intent_id: row.payment_intent_id,
    checkout_session_id: row.checkout_session_id,
    notes: row.notes,
    confirmed_at: row.confirmed_at,
    cancelled_at: row.cancelled_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    booking_rules: rulesSchema.parse(row.booking_rules ?? {}),
    provider_name: row.providers?.name,
    provider_slug: row.providers?.slug,
    program_title_en: row.programs?.title_en,
    program_title_zh: row.programs?.title_zh,
    session_title_en: row.sessions?.title_en,
    session_title_zh: row.sessions?.title_zh,
    child_name: row.family_children?.display_name,
    starts_at: row.occurrences?.starts_at,
    ends_at: row.occurrences?.ends_at,
    occurrence_status: row.occurrences?.status,
    place: [
      row.occurrences?.session_locations?.locations?.name,
      row.occurrences?.session_locations?.locations?.address_line1,
      row.occurrences?.session_locations?.locations?.city,
    ]
      .filter(Boolean)
      .join(", "),
    timezone: row.occurrences?.timezone,
  };
}

export async function getFamilyEnrollments(): Promise<{
  enrollments: readonly EnrollmentRecord[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { enrollments: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as EnrollmentQueryClient)
      .from("enrollments")
      .select(SELECT_ENROLLMENT)
      .eq("family_profile_id", claims.sub)
      .order("created_at", { ascending: false });
    if (error) return { enrollments: [], error: true };
    return {
      enrollments: ((data ?? []) as RawEnrollmentRow[]).map(mapEnrollmentRow),
      error: false,
    };
  } catch {
    return { enrollments: [], error: true };
  }
}

export async function getProviderEnrollments(providerId: string): Promise<{
  enrollments: readonly EnrollmentRecord[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { enrollments: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as EnrollmentQueryClient)
      .from("enrollments")
      .select(SELECT_ENROLLMENT)
      .eq("provider_id", providerId)
      .order("created_at", { ascending: false });
    if (error) return { enrollments: [], error: true };
    return {
      enrollments: ((data ?? []) as RawEnrollmentRow[]).map(mapEnrollmentRow),
      error: false,
    };
  } catch {
    return { enrollments: [], error: true };
  }
}

export async function getProviderPaymentDashboard(providerId: string): Promise<{
  account: ProviderPaymentAccount | null;
  records: readonly PaymentRecord[];
  summary: PaymentLedgerSummary;
  error: boolean;
}> {
  const emptySummary: PaymentLedgerSummary = {
    grossCents: 0,
    platformFeeCents: 0,
    providerPayoutCents: 0,
    refundedCents: 0,
    chargeCount: 0,
    refundCount: 0,
    currency: "CAD",
  };
  const claims = await getVerifiedAuthClaims();
  if (!claims) {
    return { account: null, records: [], summary: emptySummary, error: false };
  }
  try {
    const client = await createSupabaseServerClient();
    const db = client as unknown as PaymentDashboardClient;
    const [accountRes, recordsRes] = await Promise.all([
      db
        .from("provider_payment_accounts")
        .select("*")
        .eq("provider_id", providerId)
        .maybeSingle(),
      db
        .from("payment_records")
        .select("*")
        .eq("provider_id", providerId)
        .order("created_at", { ascending: false }),
    ]);

    const records = (recordsRes.data ?? []) as PaymentRecord[];
    const summary = records.reduce<PaymentLedgerSummary>(
      (acc, row) => {
        if (row.kind === "charge" && row.status === "succeeded") {
          return {
            ...acc,
            grossCents: acc.grossCents + row.amount_cents,
            platformFeeCents: acc.platformFeeCents + row.platform_fee_cents,
            providerPayoutCents:
              acc.providerPayoutCents + row.provider_payout_cents,
            chargeCount: acc.chargeCount + 1,
            currency: row.currency,
          };
        }
        if (row.kind === "refund") {
          return {
            ...acc,
            refundedCents: acc.refundedCents + row.amount_cents,
            refundCount: acc.refundCount + 1,
          };
        }
        return acc;
      },
      { ...emptySummary },
    );

    return {
      account: (accountRes.data as ProviderPaymentAccount | null) ?? null,
      records,
      summary,
      error: Boolean(accountRes.error || recordsRes.error),
    };
  } catch {
    return { account: null, records: [], summary: emptySummary, error: true };
  }
}

type RawEnrollmentRow = {
  id: string;
  family_profile_id: string;
  child_id: string | null;
  provider_id: string;
  program_id: string;
  session_id: string;
  occurrence_id: string;
  status: string;
  quantity: number;
  unit_price_cents: number;
  subtotal_cents: number;
  platform_fee_cents: number;
  provider_payout_cents: number;
  currency: string;
  payment_mode: string;
  payment_intent_id: string | null;
  checkout_session_id: string | null;
  notes: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  booking_rules?: unknown;
  providers?: { name?: string; slug?: string } | null;
  programs?: { title_en?: string; title_zh?: string } | null;
  sessions?: { title_en?: string; title_zh?: string } | null;
  family_children?: { display_name?: string } | null;
  occurrences?: {
    starts_at?: string;
    ends_at?: string;
    status?: string;
    timezone?: string;
    session_locations?: {
      locations?: {
        name: string;
        address_line1?: string;
        city?: string;
      } | null;
    } | null;
  } | null;
};

type EnrollmentQueryClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        val: string,
      ) => {
        order: (
          col: string,
          opts: { ascending: boolean },
        ) => Promise<{ data: unknown; error: unknown }>;
      };
    };
  };
};

type PaymentDashboardClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        val: string,
      ) => {
        maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
        order: (
          col: string,
          opts: { ascending: boolean },
        ) => Promise<{ data: unknown; error: unknown }>;
      };
    };
  };
};
