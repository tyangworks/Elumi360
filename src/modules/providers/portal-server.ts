import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getPublicProviderById } from "./server";
import { getCurrentProviderClaims } from "./claim/server";
import type { ProviderClaimRequest } from "./claim/types";
import {
  isValidProviderPortalPayload,
  type ManagedProvider,
  type ProviderPortalPayload,
} from "./portal";

export type PortalResult = {
  providers: readonly ManagedProvider[];
  error: boolean;
};
export type ProviderWorkspaceClaim = Readonly<{
  claim: ProviderClaimRequest;
  provider: Awaited<ReturnType<typeof getPublicProviderById>>;
}>;

export type ProviderWorkspaceResult = Readonly<{
  providers: readonly ManagedProvider[];
  claims: readonly ProviderWorkspaceClaim[];
  error: boolean;
}>;
export type ProviderTaxonomyOptions = Readonly<{
  providerTypes: readonly { id: string; name_en: string; name_zh: string }[];
  categories: readonly { id: string; name_en: string; name_zh: string }[];
}>;

export async function getProviderTaxonomyCatalog(): Promise<{
  options: ProviderTaxonomyOptions;
  error: boolean;
}> {
  try {
    const client = await createSupabaseServerClient();
    const [types, categories] = await Promise.all([
      client
        .from("provider_types")
        .select("id,name_en,name_zh")
        .eq("status", "active")
        .order("name_en"),
      client
        .from("activity_categories")
        .select("id,name_en,name_zh")
        .eq("status", "active")
        .order("name_en"),
    ]);
    return {
      options: {
        providerTypes: types.data ?? [],
        categories: categories.data ?? [],
      },
      error: Boolean(types.error || categories.error),
    };
  } catch {
    return { options: { providerTypes: [], categories: [] }, error: true };
  }
}

export async function getManageableProviders(): Promise<PortalResult> {
  if (!(await getVerifiedAuthClaims())) return { providers: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_list_manageable");
    return {
      providers: error ? [] : ((data ?? []) as ManagedProvider[]),
      error: Boolean(error),
    };
  } catch {
    return { providers: [], error: true };
  }
}

export async function getManageableProvider(providerId: string) {
  if (!(await getVerifiedAuthClaims())) return null;
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_get_manageable", {
      p_provider_id: providerId,
    });
    return !error && data && !Array.isArray(data) && typeof data.id === "string"
      ? (data as ManagedProvider)
      : null;
  } catch {
    return null;
  }
}

export async function getProviderWorkspace(): Promise<ProviderWorkspaceResult> {
  if (!(await getVerifiedAuthClaims()))
    return { providers: [], claims: [], error: false };

  const [managed, currentClaims] = await Promise.all([
    getManageableProviders(),
    getCurrentProviderClaims(),
  ]);
  if (managed.error || currentClaims.error)
    return { providers: [], claims: [], error: true };

  const claims = await Promise.all(
    currentClaims.claims.map(async (claim) => ({
      claim,
      provider: await getPublicProviderById(claim.provider_id),
    })),
  );
  return { providers: managed.providers, claims, error: false };
}

export async function createProviderForOwner(payload: ProviderPortalPayload) {
  try {
    if (!isValidProviderPortalPayload(payload, { requireSlug: false }))
      return { status: "invalid" as const };
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_create_for_owner", {
      p_payload: payload,
    });
    if (!error && typeof data === "string")
      return { status: "success" as const, id: data };
    return {
      status:
        error?.code === "23505" ? ("duplicate" as const) : ("invalid" as const),
    };
  } catch {
    return { status: "error" as const };
  }
}

export async function updateProviderForMember(
  id: string,
  payload: ProviderPortalPayload,
  expected: string,
) {
  try {
    if (!isValidProviderPortalPayload(payload, { requireSlug: false }))
      return { status: "invalid" as const };
    if (typeof expected !== "string" || Number.isNaN(Date.parse(expected)))
      return { status: "invalid" as const };
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("provider_update_for_member", {
      p_provider_id: id,
      p_payload: payload,
      p_expected_updated_at: expected,
    });
    if (!error) return { status: "success" as const };
    return {
      status:
        error.code === "40001"
          ? ("conflict" as const)
          : error.code === "42501"
            ? ("forbidden" as const)
            : ("invalid" as const),
    };
  } catch {
    return { status: "error" as const };
  }
}

export async function getProviderTaxonomyOptions(providerId: string) {
  const empty: ProviderTaxonomyOptions = { providerTypes: [], categories: [] };
  try {
    const client = await createSupabaseServerClient();
    const [assigned, types, categories] = await Promise.all([
      client.rpc("provider_get_taxonomy", { p_provider_id: providerId }),
      client
        .from("provider_types")
        .select("id,name_en,name_zh")
        .eq("status", "active")
        .order("name_en"),
      client
        .from("activity_categories")
        .select("id,name_en,name_zh")
        .eq("status", "active")
        .order("name_en"),
    ]);
    if (assigned.error || types.error || categories.error || !assigned.data)
      return {
        options: empty,
        assigned: { providerTypeIds: [], categoryIds: [] },
        error: true,
      };
    const value = assigned.data as {
      provider_type_ids?: unknown;
      activity_category_ids?: unknown;
    };
    return {
      options: {
        providerTypes: types.data ?? [],
        categories: categories.data ?? [],
      },
      assigned: {
        providerTypeIds: Array.isArray(value.provider_type_ids)
          ? value.provider_type_ids.filter(
              (id): id is string => typeof id === "string",
            )
          : [],
        categoryIds: Array.isArray(value.activity_category_ids)
          ? value.activity_category_ids.filter(
              (id): id is string => typeof id === "string",
            )
          : [],
      },
      error: false,
    };
  } catch {
    return {
      options: empty,
      assigned: { providerTypeIds: [], categoryIds: [] },
      error: true,
    };
  }
}

export async function assignProviderTaxonomyForMember(
  providerId: string,
  providerTypeIds: string[],
  categoryIds: string[],
) {
  try {
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("provider_assign_taxonomy", {
      p_provider_id: providerId,
      p_provider_type_ids: providerTypeIds,
      p_activity_category_ids: categoryIds,
    });
    return {
      status: error
        ? error.code === "42501"
          ? "forbidden"
          : "error"
        : "success",
    } as const;
  } catch {
    return { status: "error" as const };
  }
}

export async function getProviderMemberships(providerId: string) {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_list_memberships", {
      p_provider_id: providerId,
    });
    return { memberships: error ? [] : (data ?? []), error: Boolean(error) };
  } catch {
    return { memberships: [], error: true };
  }
}
