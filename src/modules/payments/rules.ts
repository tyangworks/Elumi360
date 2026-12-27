import { z } from "zod";

const rule = z.object({
  scope: z.union([z.literal("global"), z.string().uuid()]),
  rate: z.union([
    z.literal("inherit"),
    z.string().regex(/^\d{1,2}(\.\d{1,2})?$/),
  ]),
  months: z.union([z.literal("inherit"), z.string().regex(/^\d+$/)]),
  start: z.string(),
  revision: z.string().regex(/^\d+$/),
});

export function parseRule(input: FormData) {
  const parsed = rule.safeParse(Object.fromEntries(input));
  if (!parsed.success) return null;
  const { scope, rate, months, start, revision } = parsed.data;
  if (scope === "global" && (rate === "inherit" || months === "inherit"))
    return null;
  const bps = rate === "inherit" ? -1 : Math.round(Number(rate) * 100);
  const duration = months === "inherit" ? -1 : Number(months);
  if (
    bps > 5000 ||
    !Number.isSafeInteger(duration) ||
    duration > 2147483647 ||
    Number(revision) > 2147483647
  )
    return null;
  if (duration > 0 ? !z.iso.date().safeParse(start).success : start !== "")
    return null;
  return {
    p_provider: scope,
    p_bps: bps,
    p_months: duration,
    p_start: start,
    p_revision: Number(revision),
  };
}

export type RuleValues = {
  fee_bps: number | null;
  trial_months: number | null;
  trial_start: string | null;
  revision: number;
};
