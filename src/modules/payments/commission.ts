import type { CommissionSplit, CurrencyCode } from "./types";

export const DEFAULT_CURRENCY: CurrencyCode = "CAD";
export const DEFAULT_PLATFORM_FEE_BPS = 1000; // 10.00%

export function normalizeCurrency(value: unknown): CurrencyCode {
  return value === "USD" ? "USD" : "CAD";
}

export function computeCommissionSplit(input: {
  unitPriceCents: number;
  quantity: number;
  platformFeeBps?: number;
  currency?: unknown;
}): CommissionSplit {
  const unitPriceCents = Math.max(0, Math.trunc(input.unitPriceCents));
  const quantity = Math.max(1, Math.min(20, Math.trunc(input.quantity)));
  const rawFeeBps = input.platformFeeBps ?? DEFAULT_PLATFORM_FEE_BPS;
  const platformFeeBps = Math.max(0, Math.min(5000, Math.trunc(rawFeeBps)));
  const currency = normalizeCurrency(input.currency);

  const subtotalCents = unitPriceCents * quantity;
  const platformFeeCents = Math.floor((subtotalCents * platformFeeBps) / 10000);
  const providerPayoutCents = subtotalCents - platformFeeCents;

  return {
    unitPriceCents,
    quantity,
    subtotalCents,
    platformFeeBps,
    platformFeeCents,
    providerPayoutCents,
    currency,
  };
}

export function formatMoney(
  cents: number,
  currency: string = DEFAULT_CURRENCY,
  locale: string = "en",
): string {
  const safeCurrency = normalizeCurrency(currency);
  const intlLocale = locale === "zh" ? "zh-CN" : "en-CA";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: safeCurrency,
  }).format(cents / 100);
}

export function formatFeePercentage(feeBps: number): string {
  return `${(feeBps / 100).toFixed(feeBps % 100 === 0 ? 0 : 2)}%`;
}
