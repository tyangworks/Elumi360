import type { Database, Json } from "@/types/database.types";

export type LocationStatus = Database["public"]["Enums"]["location_status"];
export type LocationRow = Database["public"]["Tables"]["locations"]["Row"];

export type LocationPayload = Readonly<{
  name: string;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  region?: string | null;
  postal_code?: string | null;
  country?: string | null;
  is_default?: boolean;
  sort_order?: number;
}>;

export function parseLocationPayload(
  formData: FormData,
): LocationPayload | null {
  const name = formData.get("name");
  if (typeof name !== "string" || name.trim().length === 0) return null;
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const sort = formData.get("sort_order");
  const sortText = typeof sort === "string" ? sort.trim() : "";
  const sortOrder = sortText ? Number(sortText) : 0;
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000)
    return null;
  return {
    name: name.trim(),
    address_line1: text("address_line1"),
    address_line2: text("address_line2"),
    city: text("city"),
    region: text("region"),
    postal_code: text("postal_code"),
    country: text("country"),
    is_default: formData.get("is_default") === "on",
    sort_order: sortOrder,
  };
}

export function locationPayloadJson(payload: LocationPayload): Json {
  return payload as unknown as Json;
}
