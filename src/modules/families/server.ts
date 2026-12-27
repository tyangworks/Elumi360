import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import type { FamilyChild, FamilyFavorite } from "./types";

export async function getFamilyChildren(): Promise<{
  children: readonly FamilyChild[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { children: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as UntypedClient)
      .from("family_children")
      .select("*")
      .eq("profile_id", claims.sub)
      .order("created_at", { ascending: true });
    if (error) return { children: [], error: true };
    return { children: (data ?? []) as FamilyChild[], error: false };
  } catch {
    return { children: [], error: true };
  }
}

export async function getFamilyFavorites(): Promise<{
  favorites: readonly FamilyFavorite[];
  error: boolean;
}> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { favorites: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await (client as unknown as UntypedClient)
      .from("family_favorites")
      .select(
        "id,profile_id,provider_id,program_id,created_at,providers(name,slug)",
      )
      .eq("profile_id", claims.sub)
      .order("created_at", { ascending: false });
    if (error) return { favorites: [], error: true };
    const favorites = ((data ?? []) as FavoriteRow[]).map((row) => ({
      id: row.id,
      profile_id: row.profile_id,
      provider_id: row.provider_id,
      program_id: row.program_id,
      created_at: row.created_at,
      provider_name: row.providers?.name,
      provider_slug: row.providers?.slug,
    }));
    return { favorites, error: false };
  } catch {
    return { favorites: [], error: true };
  }
}

export async function isProviderFavorited(
  providerId: string,
): Promise<boolean> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return false;
  try {
    const client = await createSupabaseServerClient();
    const { data } = await (client as unknown as UntypedClient)
      .from("family_favorites")
      .select("id")
      .eq("profile_id", claims.sub)
      .eq("provider_id", providerId)
      .is("program_id", null)
      .maybeSingle();
    return Boolean(data);
  } catch {
    return false;
  }
}

type FavoriteRow = {
  id: string;
  profile_id: string;
  provider_id: string;
  program_id: string | null;
  created_at: string;
  providers?: { name?: string; slug?: string } | null;
};

type UntypedClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (
        col: string,
        val: string,
      ) => {
        order: (
          col: string,
          opts: { ascending: boolean },
        ) => Promise<{ data: unknown; error: unknown }>;
        eq: (
          col2: string,
          val2: string,
        ) => {
          is: (
            col3: string,
            val3: null,
          ) => {
            maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
          };
        };
      };
    };
  };
};
