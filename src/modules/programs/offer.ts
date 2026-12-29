import { z } from "zod";
export const kinds = {
  single: ["单次课", "Single lesson"],
  trial: ["单次体验课", "Trial lesson"],
  series: ["固定周期班", "Recurring class"],
  term: ["学期班", "Term class"],
  pack: ["课时包", "Lesson pack"],
  appointment: ["预约制", "By appointment"],
} as const;
export type Kind = keyof typeof kinds;
export type Price = { price_cents?: number | null; currency?: string };
export function parsePrice(f: FormData) {
  const amount = String(f.get("amount") ?? "").trim();
  const currency = String(f.get("currency") ?? "CAD");
  if (
    !["CAD", "USD"].includes(currency) ||
    (amount && !/^\d{1,7}(\.\d{1,2})?$/.test(amount))
  )
    return null;
  const [whole, fraction = ""] = amount.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents > 100000000
    ? null
    : { price_cents: amount ? cents : null, currency };
}
export const planSchema = z.object({
  kind: z.enum(["single", "trial", "series", "term", "pack", "appointment"]),
  size: z.number().nullable(),
  dates: z.array(
    z.object({
      id: z.uuid(),
      time: z.string(),
      start: z.string(),
      end: z.string(),
      campus: z.string().nullable(),
      available: z.boolean(),
    }),
  ),
});
export type CoursePlan = z.infer<typeof planSchema>;
export function priceLabel(p: Price, zh: boolean) {
  return p.price_cents == null
    ? zh
      ? "未定价"
      : "Unpriced"
    : p.price_cents === 0
      ? zh
        ? "免费"
        : "Free"
      : p.currency + " " + (p.price_cents / 100).toFixed(2);
}
