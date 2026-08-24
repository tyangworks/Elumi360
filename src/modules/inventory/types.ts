import type { Database, Json } from "@/types/database.types";

export type InventoryRow =
  Database["public"]["Tables"]["occurrence_inventory"]["Row"];
export type InventoryPayload = Readonly<{
  capacity: number;
}>;
export type PublicOccurrenceInventory = {
  occurrence_id: string;
  session_id: string;
  location_id: string | null;
  starts_at: string;
  ends_at: string;
  timezone: string;
  status: Database["public"]["Enums"]["occurrence_status"];
  capacity: number;
  remaining_capacity: number;
};

export function parseInventoryPayload(
  formData: FormData,
): InventoryPayload | null {
  const integer = (key: string) => {
    const value = formData.get(key);
    if (typeof value !== "string" || !/^\d+$/u.test(value.trim())) return null;
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  };
  if (
    formData.has("held_count") ||
    formData.has("reserved_count") ||
    formData.has("confirmed_count")
  )
    return null;
  const capacity = integer("capacity");
  if (capacity === null) return null;
  return {
    capacity,
  };
}

export function inventoryPayloadJson(payload: InventoryPayload): Json {
  return payload as unknown as Json;
}
