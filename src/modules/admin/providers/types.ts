import type { Database } from "@/types/database.types";
import type { Json } from "@/types/database.types";

export type AdminProvider = Database["public"]["Tables"]["providers"]["Row"];
export type ProviderStatus = Database["public"]["Enums"]["provider_status"];

const ALLOWED_SOCIAL_KEYS = new Set([
  "facebook",
  "instagram",
  "youtube",
  "linkedin",
  "tiktok",
]);

export type AdminProviderQuery = Readonly<{
  query: string;
  status: ProviderStatus | "";
  page: number;
  sort: "name_asc" | "name_desc" | "updated_asc" | "updated_desc" | "status";
}>;

export function parseAdminProviderQuery(
  query: unknown,
  status: unknown,
  page: unknown,
  sort: unknown = "updated_desc",
): AdminProviderQuery {
  const parsed = typeof page === "string" ? Number(page) : Number.NaN;
  return {
    query: typeof query === "string" ? query.trim().slice(0, 80) : "",
    status: status === "active" || status === "inactive" ? status : "",
    page: Number.isInteger(parsed) && parsed > 0 && parsed <= 1000 ? parsed : 1,
    sort:
      sort === "name_asc" ||
      sort === "name_desc" ||
      sort === "updated_asc" ||
      sort === "updated_desc" ||
      sort === "status"
        ? sort
        : "updated_desc",
  };
}

export type AdminProviderActionState = Readonly<{
  status: "idle" | "success" | "invalid" | "forbidden" | "conflict" | "error";
  message?: string;
}>;

export function parseAdminProviderPayload(
  value: unknown,
): { ok: true; payload: Json } | { ok: false; error: "invalid" } {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return { ok: false, error: "invalid" };
  const input = value as Record<string, unknown>;
  const text = (key: string, max: number, required = false): string | null => {
    const raw = input[key];
    if (typeof raw !== "string") return required ? null : "";
    const trimmed = raw.trim();
    return trimmed.length === 0
      ? required
        ? null
        : ""
      : trimmed.length <= max
        ? trimmed
        : null;
  };
  const slug = text("slug", 120, true);
  const name = text("name", 200, true);
  if (!slug || !name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug))
    return { ok: false, error: "invalid" };
  const fields: Record<string, Json> = { slug, name };
  for (const [key, max] of [
    ["alternate_name", 200],
    ["name_zh", 200],
    ["description", 2000],
    ["description_zh", 2000],
    ["category", 120],
    ["category_zh", 120],
    ["locality", 160],
    ["region", 120],
    ["service_area", 500],
    ["public_address", 500],
    ["public_phone", 40],
    ["public_email", 320],
    ["website_url", 2048],
    ["logo_url", 2048],
    ["cover_image_url", 2048],
  ] as const) {
    const parsed = text(key, max);
    if (parsed === null) return { ok: false, error: "invalid" };
    if (parsed) fields[key] = parsed;
  }
  for (const key of ["website_url", "logo_url", "cover_image_url"])
    if (
      fields[key] &&
      typeof fields[key] === "string" &&
      !/^https?:\/\/[^\s]+$/u.test(fields[key] as string)
    )
      return { ok: false, error: "invalid" };
  if (
    fields.public_phone &&
    !/^[+0-9(). -]+$/u.test(fields.public_phone as string)
  )
    return { ok: false, error: "invalid" };
  if (
    fields.public_email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(fields.public_email as string)
  )
    return { ok: false, error: "invalid" };
  const activities = text("activity_types", 1500);
  if (activities === null) return { ok: false, error: "invalid" };
  if (activities) {
    const items = activities.split(",").map((item) => item.trim());
    if (items.some((item) => item.length === 0 || item.length > 120))
      return { ok: false, error: "invalid" };
    const unique = [...new Set(items)];
    if (unique.length === 0 || unique.length > 12)
      return { ok: false, error: "invalid" };
    fields.activity_types = unique;
  }
  const social = text("social_links", 4000);
  if (social === null) return { ok: false, error: "invalid" };
  if (social) {
    try {
      const parsed = JSON.parse(social) as unknown;
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      )
        return { ok: false, error: "invalid" };
      const normalized: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed)) {
        if (
          !ALLOWED_SOCIAL_KEYS.has(key.toLowerCase()) ||
          typeof value !== "string" ||
          !/^https?:\/\/[^\s]+$/u.test(value)
        )
          return { ok: false, error: "invalid" };
        normalized[key.toLowerCase()] = value;
      }
      fields.social_links = normalized;
    } catch {
      return { ok: false, error: "invalid" };
    }
  }
  for (const key of ["audience_age_min", "audience_age_max"]) {
    const raw = text(key, 3);
    if (raw === null) return { ok: false, error: "invalid" };
    if (raw) {
      const age = Number(raw);
      if (!Number.isInteger(age) || age < 0 || age > 125)
        return { ok: false, error: "invalid" };
      fields[key] = age;
    }
  }
  if (
    typeof fields.audience_age_min === "number" &&
    typeof fields.audience_age_max === "number" &&
    fields.audience_age_min > fields.audience_age_max
  )
    return { ok: false, error: "invalid" };
  return { ok: true, payload: fields };
}
