import { z } from "zod";

export type ProviderReview = Readonly<{
  id: string;
  provider_id: string;
  program_id: string | null;
  author_profile_id: string;
  rating: number;
  title: string;
  body: string;
  verified_enrollment: boolean;
  status: "published" | "hidden";
  created_at: string;
  updated_at: string;
}>;

export type RatingSummary = Readonly<{
  averageRating: number | null;
  reviewCount: number;
}>;

export const createReviewSchema = z.object({
  provider_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(2000),
});

export function summarizeRatings(
  reviews: readonly Pick<ProviderReview, "rating">[],
): RatingSummary {
  if (reviews.length === 0) {
    return { averageRating: null, reviewCount: 0 };
  }
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return {
    averageRating: Math.round((sum / reviews.length) * 10) / 10,
    reviewCount: reviews.length,
  };
}
