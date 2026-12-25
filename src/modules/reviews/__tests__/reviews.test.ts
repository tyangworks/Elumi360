import { describe, expect, it } from "vitest";
import { summarizeRatings } from "../types";

describe("reviews rating summary", () => {
  it("returns null average for empty list", () => {
    expect(summarizeRatings([])).toEqual({
      averageRating: null,
      reviewCount: 0,
    });
  });

  it("rounds average rating to 1 decimal place", () => {
    expect(
      summarizeRatings([{ rating: 5 }, { rating: 4 }, { rating: 4 }]),
    ).toEqual({ averageRating: 4.3, reviewCount: 3 });
  });
});
