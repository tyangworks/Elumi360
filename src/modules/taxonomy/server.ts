import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";

import {
  parseTaxonomyAlias,
  parseTaxonomyId,
  parseTaxonomyLabel,
  parseTaxonomySlug,
  parseTaxonomySortOrder,
  generateTaxonomyIdentifiers,
  type ActivityCategory,
  type LegacyTaxonomyReview,
  type ProviderType,
  type TaxonomyAlias,
} from "./types";

function parseIdList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const ids = value.map(parseTaxonomyId);
  return ids.every((id): id is string => Boolean(id))
    ? [...new Set(ids)]
    : null;
}

export async function getPublicActivityCategories() {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("activity_categories")
      .select(
        "id,code,slug,name_en,name_zh,parent_id,sort_order,status,successor_id,created_at,updated_at",
      )
      .eq("status", "active")
      .order("sort_order", { ascending: true })
      .order("slug", { ascending: true });
    return {
      records: (data ?? []) as ActivityCategory[],
      error: Boolean(error),
    };
  } catch {
    return { records: [], error: true };
  }
}

export async function getPublicActivityCategoryBySlug(value: unknown) {
  const slug = parseTaxonomySlug(value);
  if (!slug) return { record: null, error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("activity_categories")
      .select(
        "id,code,slug,name_en,name_zh,parent_id,sort_order,status,successor_id,created_at,updated_at",
      )
      .eq("slug", slug)
      .eq("status", "active")
      .maybeSingle();
    return {
      record: (data as ActivityCategory | null) ?? null,
      error: Boolean(error),
    };
  } catch {
    return { record: null, error: true };
  }
}

export async function getPublicProvidersForActivityCategory(value: unknown) {
  const slug = parseTaxonomySlug(value);
  if (!slug) return { providers: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc(
      "get_public_providers_for_activity_category",
      { p_slug: slug },
    );
    return { providers: data ?? [], error: Boolean(error) };
  } catch {
    return { providers: [], error: true };
  }
}

export async function getAdminTaxonomy() {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const [
      categories,
      types,
      aliases,
      legacy,
      providerAssignments,
      typeAssignments,
      providers,
    ] = await Promise.all([
      client
        .from("activity_categories")
        .select("*")
        .order("sort_order")
        .order("slug"),
      client.from("provider_types").select("*").order("slug"),
      client.from("taxonomy_aliases").select("*").order("normalized_alias"),
      client
        .from("provider_taxonomy_legacy_review")
        .select("*")
        .order("created_at", { ascending: false }),
      client
        .from("provider_activity_categories")
        .select("activity_category_id"),
      client.from("provider_provider_types").select("provider_type_id"),
      client
        .from("providers")
        .select("id,slug,name,name_zh")
        .eq("status", "active")
        .order("name")
        .order("slug"),
    ]);
    const categoryReferences = new Map<string, number>();
    for (const row of providerAssignments.data ?? [])
      categoryReferences.set(
        row.activity_category_id,
        (categoryReferences.get(row.activity_category_id) ?? 0) + 1,
      );
    const typeReferences = new Map<string, number>();
    for (const row of typeAssignments.data ?? [])
      typeReferences.set(
        row.provider_type_id,
        (typeReferences.get(row.provider_type_id) ?? 0) + 1,
      );
    const categoryNames = new Map(
      (categories.data ?? []).map((item) => [item.id, item.name_en]),
    );
    const typeNames = new Map(
      (types.data ?? []).map((item) => [item.id, item.name_en]),
    );
    return {
      categories: ((categories.data ?? []) as ActivityCategory[]).map(
        (item) => ({
          ...item,
          reference_count: categoryReferences.get(item.id) ?? 0,
        }),
      ),
      types: ((types.data ?? []) as ProviderType[]).map((item) => ({
        ...item,
        reference_count: typeReferences.get(item.id) ?? 0,
      })),
      aliases: (aliases.data ?? []).map((alias) => ({
        ...(alias as TaxonomyAlias),
        target_name: alias.activity_category_id
          ? (categoryNames.get(alias.activity_category_id) ??
            alias.activity_category_id)
          : alias.provider_type_id
            ? (typeNames.get(alias.provider_type_id) ?? alias.provider_type_id)
            : "",
      })),
      legacy: (legacy.data ?? []) as LegacyTaxonomyReview[],
      providers: providers.data ?? [],
      error: Boolean(
        categories.error ||
        types.error ||
        aliases.error ||
        legacy.error ||
        providerAssignments.error ||
        typeAssignments.error ||
        providers.error,
      ),
    };
  } catch {
    return {
      categories: [],
      types: [],
      aliases: [],
      legacy: [],
      providers: [],
      error: true,
    };
  }
}

export async function createActivityCategory(payload: unknown) {
  const input = payload as Record<string, unknown>;
  const nameEn = parseTaxonomyLabel(input.name_en);
  const nameZh = parseTaxonomyLabel(input.name_zh);
  const parentId = input.parent_id ? parseTaxonomyId(input.parent_id) : null;
  const sortOrder = parseTaxonomySortOrder(input.sort_order ?? 0);
  if (
    !nameEn ||
    !nameZh ||
    (input.parent_id && !parentId) ||
    sortOrder === null
  )
    return "invalid" as const;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const base = generateTaxonomyIdentifiers(nameEn, nameZh, "category");
    let data: { id: string } | null = null;
    for (let attempt = 0; attempt < 12 && !data; attempt += 1) {
      const suffix = attempt === 0 ? "" : "-" + (attempt + 1);
      const slug = base.slugBase.slice(0, 120 - suffix.length) + suffix;
      const code =
        base.codeBase.slice(0, 80 - suffix.length).replace(/-$/u, "") +
        suffix.replace(/-/gu, "_");
      const existing = await client
        .from("activity_categories")
        .select("id")
        .or("code.eq." + code + ",slug.eq." + slug)
        .limit(1);
      if (existing.error) return "error" as const;
      if (existing.data?.length) continue;
      const inserted = await client
        .from("activity_categories")
        .insert({
          code,
          slug,
          name_en: nameEn,
          name_zh: nameZh,
          parent_id: parentId,
          sort_order: sortOrder,
        })
        .select("id")
        .single();
      if (!inserted.error && inserted.data) data = inserted.data;
      else if (inserted.error?.code !== "23505") return "error" as const;
    }
    if (!data) return "conflict" as const;
    const matchResult = await client.rpc(
      "admin_apply_activity_category_match",
      {
        p_category_id: data.id,
      },
    );
    if (matchResult.error) return "error" as const;
    return "success" as const;
  } catch {
    return "forbidden" as const;
  }
}

export async function createProviderType(payload: unknown) {
  const input = payload as Record<string, unknown>;
  const nameEn = parseTaxonomyLabel(input.name_en);
  const nameZh = parseTaxonomyLabel(input.name_zh);
  if (!nameEn || !nameZh) return "invalid" as const;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const base = generateTaxonomyIdentifiers(nameEn, nameZh, "type");
    let data: { id: string } | null = null;
    for (let attempt = 0; attempt < 12 && !data; attempt += 1) {
      const suffix = attempt === 0 ? "" : "-" + (attempt + 1);
      const slug = base.slugBase.slice(0, 120 - suffix.length) + suffix;
      const code =
        base.codeBase.slice(0, 80 - suffix.length).replace(/-$/u, "") +
        suffix.replace(/-/gu, "_");
      const existing = await client
        .from("provider_types")
        .select("id")
        .or("code.eq." + code + ",slug.eq." + slug)
        .limit(1);
      if (existing.error) return "error" as const;
      if (existing.data?.length) continue;
      const inserted = await client
        .from("provider_types")
        .insert({ code, slug, name_en: nameEn, name_zh: nameZh })
        .select("id")
        .single();
      if (!inserted.error && inserted.data) data = inserted.data;
      else if (inserted.error?.code !== "23505") return "error" as const;
    }
    if (!data) return "conflict" as const;
    const matchResult = await client.rpc("admin_apply_provider_type_match", {
      p_provider_type_id: data.id,
    });
    if (matchResult.error) return "error" as const;
    return "success" as const;
  } catch {
    return "forbidden" as const;
  }
}

export async function createTaxonomyAlias(payload: unknown) {
  const input = payload as Record<string, unknown>;
  const alias = parseTaxonomyAlias(input.alias);
  const providerTypeId = input.provider_type_id
    ? parseTaxonomyId(input.provider_type_id)
    : null;
  const categoryId = input.activity_category_id
    ? parseTaxonomyId(input.activity_category_id)
    : null;
  if (!alias || Boolean(providerTypeId) === Boolean(categoryId))
    return "invalid" as const;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { error } = await client.from("taxonomy_aliases").insert({
      alias,
      provider_type_id: providerTypeId,
      activity_category_id: categoryId,
    });
    if (error) return "error" as const;
    const matchResult = categoryId
      ? await client.rpc("admin_apply_activity_category_match", {
          p_category_id: categoryId,
        })
      : await client.rpc("admin_apply_provider_type_match", {
          p_provider_type_id: providerTypeId as string,
        });
    if (matchResult.error) return "error" as const;
    return "success" as const;
  } catch {
    return "forbidden" as const;
  }
}

export async function renameTaxonomyItem(
  kind: "category" | "type",
  idValue: unknown,
  nameEnValue: unknown,
  nameZhValue: unknown,
  expectedUpdatedAtValue: unknown,
) {
  const id = parseTaxonomyId(idValue);
  const nameEn = parseTaxonomyLabel(nameEnValue);
  const nameZh = parseTaxonomyLabel(nameZhValue);
  const expectedUpdatedAt =
    typeof expectedUpdatedAtValue === "string" && expectedUpdatedAtValue.trim()
      ? expectedUpdatedAtValue
      : null;
  if (!id || !nameEn || !nameZh || !expectedUpdatedAt)
    return "invalid" as const;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result =
      kind === "category"
        ? await client.rpc("admin_rename_activity_category", {
            p_category_id: id,
            p_name_en: nameEn,
            p_name_zh: nameZh,
            p_expected_updated_at: expectedUpdatedAt,
          })
        : await client.rpc("admin_rename_provider_type", {
            p_provider_type_id: id,
            p_name_en: nameEn,
            p_name_zh: nameZh,
            p_expected_updated_at: expectedUpdatedAt,
          });
    if (result.error)
      return result.error.code === "40001"
        ? ("conflict" as const)
        : ("error" as const);
    return "success" as const;
  } catch {
    return "forbidden" as const;
  }
}

export async function deprecateTaxonomyItem(
  kind: "category" | "type",
  idValue: unknown,
  successorValue: unknown,
  expectedUpdatedAtValue: unknown,
) {
  const id = parseTaxonomyId(idValue);
  const successorId = successorValue ? parseTaxonomyId(successorValue) : null;
  const expectedUpdatedAt =
    typeof expectedUpdatedAtValue === "string" && expectedUpdatedAtValue.trim()
      ? expectedUpdatedAtValue
      : null;
  if (!id || !successorId || !expectedUpdatedAt) return "invalid" as const;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result =
      kind === "category"
        ? await client.rpc("admin_merge_activity_category", {
            p_source_id: id,
            p_successor_id: successorId,
            p_expected_updated_at: expectedUpdatedAt,
          })
        : await client.rpc("admin_merge_provider_type", {
            p_source_id: id,
            p_successor_id: successorId,
            p_expected_updated_at: expectedUpdatedAt,
          });
    if (result.error)
      return result.error.code === "PGRST116" || result.error.code === "40001"
        ? ("conflict" as const)
        : result.error.code === "23514"
          ? ("blocked" as const)
          : ("error" as const);
    return "success" as const;
  } catch {
    return "forbidden" as const;
  }
}

export async function assignProviderTaxonomy(
  providerIdValue: unknown,
  providerTypeIdsValue: unknown,
  activityCategoryIdsValue: unknown,
) {
  const providerId = parseTaxonomyId(providerIdValue);
  const providerTypeIds = parseIdList(providerTypeIdsValue);
  const activityCategoryIds = parseIdList(activityCategoryIdsValue);
  if (!providerId || !providerTypeIds || !activityCategoryIds)
    return "invalid" as const;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("admin_assign_provider_taxonomy", {
      p_provider_id: providerId,
      p_provider_type_ids: providerTypeIds,
      p_activity_category_ids: activityCategoryIds,
    });
    return error ? ("error" as const) : ("success" as const);
  } catch {
    return "forbidden" as const;
  }
}
