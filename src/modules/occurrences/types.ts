import type { Database, Json } from "@/types/database.types";

export type OccurrenceStatus = Database["public"]["Enums"]["occurrence_status"];
export type OccurrenceProvenance =
  Database["public"]["Enums"]["occurrence_provenance"];
export type OccurrenceRow = Database["public"]["Tables"]["occurrences"]["Row"];
export type PublicOccurrence = Pick<
  OccurrenceRow,
  | "id"
  | "session_id"
  | "location_id"
  | "starts_at"
  | "ends_at"
  | "timezone"
  | "status"
>;
export type OccurrencePayload = Readonly<{
  location_id?: string | null;
  starts_at: string;
  ends_at: string;
  timezone: string;
  provenance?: OccurrenceProvenance;
  generation_key?: string | null;
  cancellation_reason?: string | null;
}>;

export function parseOccurrencePayload(
  formData: FormData,
): OccurrencePayload | null {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const starts = text("starts_at");
  const ends = text("ends_at");
  const timezone = text("timezone");
  if (!starts || !ends || !timezone) return null;
  const startMs = Date.parse(starts);
  const endMs = Date.parse(ends);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs)
    return null;
  const provenance = text("provenance") as OccurrenceProvenance | null;
  if (
    provenance &&
    !["manual", "generated", "exceptional"].includes(provenance)
  )
    return null;
  return {
    location_id: text("location_id"),
    starts_at: starts,
    ends_at: ends,
    timezone,
    provenance: provenance ?? "manual",
    generation_key: text("generation_key"),
    cancellation_reason: text("cancellation_reason"),
  };
}

export function occurrencePayloadJson(payload: OccurrencePayload): Json {
  return payload as unknown as Json;
}
