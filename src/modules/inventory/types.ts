import type { Database, Json } from "@/types/database.types";

export type InventoryRow =
  Database["public"]["Tables"]["occurrence_inventory"]["Row"];
export type InventoryPayload = Readonly<{
  capacity: number;
  held_count?: number;
  reserved_count?: number;
  confirmed_count?: number;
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
  const capacity = integer("capacity");
  const held = integer("held_count") ?? 0;
  const reserved = integer("reserved_count") ?? 0;
  const confirmed = integer("confirmed_count") ?? 0;
  if (capacity === null || held + reserved + confirmed > capacity) return null;
  return {
    capacity,
    held_count: held,
    reserved_count: reserved,
    confirmed_count: confirmed,
  };
}

export function inventoryPayloadJson(payload: InventoryPayload): Json {
  return payload as unknown as Json;
}
