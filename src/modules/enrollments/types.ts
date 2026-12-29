import type { Rules } from "../learning/rules";
import { z } from "zod";
import type { Database } from "@/types/database.types";

export type EnrollmentQuote =
  Database["public"]["Functions"]["enrollment_quote"]["Returns"][number];
import type { PaymentMode } from "@/modules/payments/types";

export type EnrollmentStatus =
  "pending_payment" | "confirmed" | "waitlisted" | "cancelled" | "refunded";

export type EnrollmentRecord = Readonly<{
  id: string;
  family_profile_id: string;
  child_id: string | null;
  provider_id: string;
  program_id: string;
  session_id: string;
  occurrence_id: string;
  status: EnrollmentStatus;
  quantity: number;
  unit_price_cents: number;
  subtotal_cents: number;
  platform_fee_cents: number;
  provider_payout_cents: number;
  currency: string;
  payment_mode: PaymentMode;
  payment_intent_id: string | null;
  checkout_session_id: string | null;
  notes: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  booking_rules?: Rules;
  provider_name?: string;
  provider_slug?: string;
  program_title_en?: string;
  program_title_zh?: string;
  session_title_en?: string;
  session_title_zh?: string;
  child_name?: string;
  starts_at?: string;
  ends_at?: string;
  occurrence_status?: string;
  place?: string;
  timezone?: string;
}>;

export type PaymentRecord = Readonly<{
  id: string;
  enrollment_id: string;
  provider_id: string;
  family_profile_id: string;
  kind: "charge" | "refund";
  payment_mode: PaymentMode;
  status: "succeeded" | "pending" | "failed" | "refunded";
  amount_cents: number;
  platform_fee_cents: number;
  provider_payout_cents: number;
  currency: string;
  external_reference: string | null;
  created_at: string;
}>;

export const enrollmentHoldSchema = z.object({
  review_id: z.string().uuid(),
  unit_cents: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().max(100000000)),
  currency: z.enum(["CAD", "USD"]),
  starts_at: z.iso.datetime({ offset: true }),
  ends_at: z.iso.datetime({ offset: true }),
  waitlist: z.enum(["yes", "no"]),
  occurrence_id: z.string().uuid(),
  child_id: z
    .string()
    .trim()
    .refine((value) => !value || z.string().uuid().safeParse(value).success)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null),
});
