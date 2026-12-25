"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { createReviewSchema } from "./types";

export async function submitReviewAction(
  formData: FormData,
  providerSlug?: string,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = createReviewSchema.safeParse({
    provider_id: formData.get("provider_id"),
    rating: formData.get("rating"),
    title: formData.get("title") ?? "",
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as ReviewMutationClient)
    .from("provider_reviews")
    .upsert(
      {
        provider_id: parsed.data.provider_id,
        author_profile_id: claims.sub,
        rating: parsed.data.rating,
        title: parsed.data.title,
        body: parsed.data.body,
        status: "published",
      },
      { onConflict: "provider_id,author_profile_id" },
    );

  if (error) return { ok: false, error: "review_failed" };
  if (providerSlug) revalidatePath(`/providers/${providerSlug}`);
  return { ok: true };
}

export async function deleteReviewAction(
  reviewId: string,
  providerSlug?: string,
): Promise<{ ok: boolean }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !reviewId) return { ok: false };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as ReviewMutationClient)
    .from("provider_reviews")
    .delete()
    .eq("id", reviewId)
    .eq("author_profile_id", claims.sub);

  if (providerSlug) revalidatePath(`/providers/${providerSlug}`);
  return { ok: !error };
}

type ReviewMutationClient = {
  from: (table: string) => {
    upsert: (
      values: Record<string, unknown>,
      opts?: { onConflict?: string },
    ) => Promise<{ error: unknown }>;
    delete: () => {
      eq: (
        col: string,
        val: string,
      ) => {
        eq: (col2: string, val2: string) => Promise<{ error: unknown }>;
      };
    };
  };
};
