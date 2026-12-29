import { kinds, parsePrice, type Price } from "./offer";
import type { Database, Json } from "@/types/database.types";

export type ProgramStatus = Database["public"]["Enums"]["program_status"];
export type ProgramRow = Database["public"]["Tables"]["programs"]["Row"];
export type ProgramMediaItem = Readonly<{
  url: string;
  alt_en?: string;
  alt_zh?: string;
}>;
export type ProgramWithLocations = ProgramRow &
  Readonly<{ location_ids: readonly string[] }>;

export type ProgramPayload = Price &
  Readonly<{
    course_kind?: string;
    pack_size?: number | null;
    activity_category_id: string;
    slug?: string | null;
    title_en: string;
    title_zh: string;
    short_description_en?: string | null;
    short_description_zh?: string | null;
    description_en?: string | null;
    description_zh?: string | null;
    skill_level?: string | null;
    age_min?: number | null;
    age_max?: number | null;
    media?: Json;
    location_ids?: readonly string[];
  }>;

export function parseProgramPayload(formData: FormData): ProgramPayload | null {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const price = parsePrice(formData),
    course_kind = text("course_kind") ?? "single",
    pack_size = course_kind === "pack" ? Number(text("pack_size")) : null;
  if (
    !price ||
    !Object.hasOwn(kinds, course_kind) ||
    (pack_size !== null &&
      (!Number.isInteger(pack_size) || pack_size < 1 || pack_size > 100000))
  )
    return null;
  const category = text("activity_category_id");
  const titleEn = text("title_en");
  const titleZh = text("title_zh");
  const slug = text("slug");
  if (!category || !titleEn || !titleZh) return null;
  const normalizedSlug = slug?.toLowerCase() ?? null;
  if (
    normalizedSlug &&
    (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(normalizedSlug) ||
      normalizedSlug.length > 120)
  )
    return null;
  const age = (key: string) => {
    const value = text(key);
    if (value === null) return null;
    const number = Number(value);
    return Number.isInteger(number) && number >= 0 && number <= 120
      ? number
      : null;
  };
  const ageMin = age("age_min");
  const ageMax = age("age_max");
  if (
    (text("age_min") !== null && ageMin === null) ||
    (text("age_max") !== null && ageMax === null)
  )
    return null;
  if (ageMin !== null && ageMax !== null && ageMin > ageMax) return null;
  const media =
    (formData.get("media") as string | null)
      ?.split(/\r?\n/u)
      .map((url) => url.trim())
      .filter(Boolean)
      .map((url) => ({ url })) ?? [];
  if (
    media.some(
      (item) => !/^https:\/\/[^\s]+$/u.test(item.url) || item.url.length > 2048,
    ) ||
    media.length > 12
  )
    return null;
  return {
    ...price,
    course_kind,
    pack_size,
    activity_category_id: category,
    slug: normalizedSlug,
    title_en: titleEn,
    title_zh: titleZh,
    short_description_en: text("short_description_en"),
    short_description_zh: text("short_description_zh"),
    description_en: text("description_en"),
    description_zh: text("description_zh"),
    skill_level: text("skill_level"),
    age_min: ageMin,
    age_max: ageMax,
    media,
    location_ids: formData
      .getAll("location_ids")
      .filter((value): value is string => typeof value === "string"),
  };
}

export function programPayloadJson(payload: ProgramPayload): Json {
  return payload as unknown as Json;
}
