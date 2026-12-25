"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { familyChildSchema } from "./types";

export async function addFamilyChildAction(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = familyChildSchema.safeParse({
    display_name: formData.get("display_name") ?? "",
    birth_year: formData.get("birth_year") ?? "",
    allergies_notes: formData.get("allergies_notes") ?? "",
    emergency_contact_name: formData.get("emergency_contact_name") ?? "",
    emergency_contact_phone: formData.get("emergency_contact_phone") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as FamilyMutationClient)
    .from("family_children")
    .insert({
      profile_id: claims.sub,
      display_name: parsed.data.display_name,
      birth_year: parsed.data.birth_year ?? null,
      allergies_notes: parsed.data.allergies_notes,
      emergency_contact_name: parsed.data.emergency_contact_name,
      emergency_contact_phone: parsed.data.emergency_contact_phone,
    });

  if (error) return { ok: false, error: "save_failed" };
  revalidatePath("/account/family");
  return { ok: true };
}

export async function updateFamilyChildAction(
  childId: string,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !childId) return { ok: false, error: "unauthorized" };

  const parsed = familyChildSchema.safeParse({
    display_name: formData.get("display_name") ?? "",
    birth_year: formData.get("birth_year") ?? "",
    allergies_notes: formData.get("allergies_notes") ?? "",
    emergency_contact_name: formData.get("emergency_contact_name") ?? "",
    emergency_contact_phone: formData.get("emergency_contact_phone") ?? "",
  });

  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as FamilyUpdateClient)
    .from("family_children")
    .update({
      display_name: parsed.data.display_name,
      birth_year: parsed.data.birth_year ?? null,
      allergies_notes: parsed.data.allergies_notes,
      emergency_contact_name: parsed.data.emergency_contact_name,
      emergency_contact_phone: parsed.data.emergency_contact_phone,
    })
    .eq("id", childId)
    .eq("profile_id", claims.sub);

  if (error) return { ok: false, error: "save_failed" };
  revalidatePath("/account/family");
  return { ok: true };
}

export async function deleteFamilyChildAction(
  childId: string,
): Promise<{ ok: boolean }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !childId) return { ok: false };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as FamilyMutationClient)
    .from("family_children")
    .delete()
    .eq("id", childId)
    .eq("profile_id", claims.sub);

  if (error) return { ok: false };
  revalidatePath("/account/family");
  return { ok: true };
}

export async function toggleFavoriteAction(
  providerId: string,
  revalidateSlug?: string,
): Promise<{ ok: boolean; favorited: boolean }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !providerId) return { ok: false, favorited: false };

  const client = await createSupabaseServerClient();
  const db = client as unknown as FavoriteMutationClient;
  const { data: existing } = await db
    .from("family_favorites")
    .select("id")
    .eq("profile_id", claims.sub)
    .eq("provider_id", providerId)
    .is("program_id", null)
    .maybeSingle();

  if (existing?.id) {
    await db
      .from("family_favorites")
      .delete()
      .eq("id", existing.id)
      .eq("profile_id", claims.sub);
    revalidatePath("/account/family");
    if (revalidateSlug) revalidatePath(`/providers/${revalidateSlug}`);
    return { ok: true, favorited: false };
  }

  const { error } = await db.from("family_favorites").insert({
    profile_id: claims.sub,
    provider_id: providerId,
    program_id: null,
  });

  revalidatePath("/account/family");
  if (revalidateSlug) revalidatePath(`/providers/${revalidateSlug}`);
  return { ok: !error, favorited: !error };
}

type FamilyUpdateClient = {
  from: (table: string) => {
    update: (values: Record<string, unknown>) => {
      eq: (
        col: string,
        val: string,
      ) => {
        eq: (col2: string, val2: string) => Promise<{ error: unknown }>;
      };
    };
  };
};

type FamilyMutationClient = {
  from: (table: string) => {
    insert: (values: Record<string, unknown>) => Promise<{ error: unknown }>;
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

type FavoriteMutationClient = {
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
          is: (
            col3: string,
            val3: null,
          ) => {
            maybeSingle: () => Promise<{ data: { id?: string } | null }>;
          };
        };
      };
    };
    insert: (values: Record<string, unknown>) => Promise<{ error: unknown }>;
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
