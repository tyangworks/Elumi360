import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  summarizeRatings,
  type ProviderReview,
  type RatingSummary,
} from "./types";

export async function getPublicProviderReviews(providerId: string): Promise<{
  reviews: readonly ProviderReview[];
  summary: RatingSummary;
  error: boolean;
}> {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as ReviewQueryClient)
      .from("provider_reviews")
      .select(
        "id,provider_id,program_id,author_profile_id,rating,title,body,verified_enrollment,status,created_at,updated_at",
      )
      .eq("provider_id", providerId)
      .eq("status", "published")
      .order("created_at", { ascending: false });
    if (error) {
      return {
        reviews: [],
        summary: { averageRating: null, reviewCount: 0 },
        error: true,
      };
    }
    const reviews = (data ?? []) as ProviderReview[];
    return {
      reviews,
      summary: summarizeRatings(reviews),
      error: false,
    };
  } catch {
    return {
      reviews: [],
      summary: { averageRating: null, reviewCount: 0 },
      error: true,
    };
  }
}

type ReviewQueryClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        val: string,
      ) => {
        eq: (
          col2: string,
          val2: string,
        ) => {
          order: (
            col3: string,
            opts: { ascending: boolean },
          ) => Promise<{ data: unknown; error: unknown }>;
        };
      };
    };
  };
};
