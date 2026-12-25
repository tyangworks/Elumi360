import { describe, expect, it } from "vitest";
import {
  computeCommissionSplit,
  formatFeePercentage,
  formatMoney,
} from "../commission";

describe("Stripe Connect commission split", () => {
  it("computes default 10% CAD platform fee and provider payout exactly", () => {
    const split = computeCommissionSplit({
      unitPriceCents: 12000,
      quantity: 2,
      currency: "CAD",
    });

    expect(split.subtotalCents).toBe(24000);
    expect(split.platformFeeBps).toBe(1000);
    expect(split.platformFeeCents).toBe(2400);
    expect(split.providerPayoutCents).toBe(21600);
    expect(split.platformFeeCents + split.providerPayoutCents).toBe(
      split.subtotalCents,
    );
    expect(split.currency).toBe("CAD");
  });

  it("handles rounding so fee + payout always equals subtotal", () => {
    const split = computeCommissionSplit({
      unitPriceCents: 999,
      quantity: 3,
      platformFeeBps: 1250,
    });

    expect(split.subtotalCents).toBe(2997);
    expect(split.platformFeeCents + split.providerPayoutCents).toBe(2997);
  });

  it("clamps invalid fee bps and quantities safely", () => {
    const split = computeCommissionSplit({
      unitPriceCents: -500,
      quantity: 99,
      platformFeeBps: 9999,
      currency: "EUR",
    });

    expect(split.unitPriceCents).toBe(0);
    expect(split.quantity).toBe(20);
    expect(split.platformFeeBps).toBe(5000);
    expect(split.currency).toBe("CAD");
  });

  it("formats CAD money and fee percentages cleanly", () => {
    expect(formatMoney(12500, "CAD", "en")).toContain("125.00");
    expect(formatFeePercentage(1000)).toBe("10%");
    expect(formatFeePercentage(1250)).toBe("12.50%");
  });
});
