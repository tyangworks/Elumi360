import type { Database } from "@/types/database.types";

export type TaxonomyStatus = Database["public"]["Enums"]["taxonomy_status"];
export type ActivityCategory =
  Database["public"]["Tables"]["activity_categories"]["Row"];
export type ProviderType =
  Database["public"]["Tables"]["provider_types"]["Row"];
export type TaxonomyAlias =
  Database["public"]["Tables"]["taxonomy_aliases"]["Row"];
export type LegacyTaxonomyReview =
  Database["public"]["Tables"]["provider_taxonomy_legacy_review"]["Row"];

export type TaxonomyReadResult<T> = Readonly<{
  records: readonly T[];
  error: boolean;
}>;

const codePattern = /^[a-z0-9]+(?:_[a-z0-9]+)*$/u;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

function boundedText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 && text.length <= max ? text : null;
}

export function parseTaxonomyCode(value: unknown): string | null {
  const code = boundedText(value, 80)?.toLowerCase() ?? null;
  return code && codePattern.test(code) ? code : null;
}

export function parseTaxonomySlug(value: unknown): string | null {
  const slug = boundedText(value, 120)?.toLowerCase() ?? null;
  return slug && slugPattern.test(slug) ? slug : null;
}

export function parseTaxonomyLabel(value: unknown): string | null {
  return boundedText(value, 200);
}

export function parseTaxonomySortOrder(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isInteger(parsed) && parsed >= -100000 && parsed <= 100000
    ? parsed
    : null;
}

export function parseTaxonomyId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    id,
  )
    ? id
    : null;
}

export function parseTaxonomyAlias(value: unknown): string | null {
  return boundedText(value, 200);
}

function stableLabelHash(value: string): string {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(7, "0");
}

function identifierWords(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, " ")
    .trim()
    .replace(/\s+/gu, "-");
}

export function generateTaxonomyIdentifiers(
  nameEn: string,
  nameZh: string,
  kind: "category" | "type",
): Readonly<{ codeBase: string; slugBase: string }> {
  const english = identifierWords(nameEn);
  const seed = nameEn.trim() + "|" + nameZh.trim();
  const slugBase = (
    english || kind + "-taxonomy-" + stableLabelHash(seed)
  ).slice(0, 100);
  return {
    slugBase,
    codeBase: slugBase.replace(/-/gu, "_").slice(0, 70),
  };
}

export function normalizeTaxonomyMatchValue(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim().toLowerCase()
    : null;
}

export function isExactTaxonomyMatch(
  rawValue: unknown,
  canonical: Readonly<{
    code: string;
    slug: string;
    name_en: string;
    name_zh: string;
  }>,
  aliases: readonly string[] = [],
): boolean {
  const normalized = normalizeTaxonomyMatchValue(rawValue);
  if (!normalized) return false;
  return [
    canonical.code,
    canonical.slug,
    canonical.name_en,
    canonical.name_zh,
    ...aliases,
  ].some((value) => normalizeTaxonomyMatchValue(value) === normalized);
}
