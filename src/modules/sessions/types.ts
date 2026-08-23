import type { Database, Json } from "@/types/database.types";

export type SessionStatus = Database["public"]["Enums"]["session_status"];
export type SessionRow = Database["public"]["Tables"]["sessions"]["Row"];
export type SessionWithLocations = SessionRow &
  Readonly<{ location_ids: readonly string[] }>;
export type SessionPayload = Readonly<{
  slug: string;
  title_en: string;
  title_zh: string;
  term_en?: string | null;
  term_zh?: string | null;
  starts_on?: string | null;
  ends_on?: string | null;
  recurrence?: Json;
  location_ids?: readonly string[];
}>;

export function parseSessionPayload(formData: FormData): SessionPayload | null {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const slug = text("slug");
  const titleEn = text("title_en");
  const titleZh = text("title_zh");
  if (
    !slug ||
    !titleEn ||
    !titleZh ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug.toLowerCase()) ||
    slug.length > 120
  )
    return null;
  const starts = text("starts_on");
  const ends = text("ends_on");
  if (
    (starts && !ends) ||
    (!starts && ends) ||
    (starts && ends && starts > ends)
  )
    return null;
  const frequency = text("recurrence_frequency");
  const interval = text("recurrence_interval");
  const max = text("recurrence_max_occurrences");
  const recurrence: Json = frequency
    ? {
        frequency,
        interval: Number(interval ?? 1),
        max_occurrences: Number(max ?? 1),
      }
    : {};
  const recurrenceInput = recurrence as {
    frequency?: string;
    interval?: number;
    max_occurrences?: number;
  };
  if (
    frequency &&
    (!["weekly", "monthly"].includes(frequency) ||
      !Number.isInteger(recurrenceInput.interval) ||
      recurrenceInput.interval! < 1 ||
      recurrenceInput.interval! > 12 ||
      !Number.isInteger(recurrenceInput.max_occurrences) ||
      recurrenceInput.max_occurrences! < 1 ||
      recurrenceInput.max_occurrences! > 52)
  )
    return null;
  return {
    slug: slug.toLowerCase(),
    title_en: titleEn,
    title_zh: titleZh,
    term_en: text("term_en"),
    term_zh: text("term_zh"),
    starts_on: starts,
    ends_on: ends,
    recurrence,
    location_ids: formData
      .getAll("location_ids")
      .filter((value): value is string => typeof value === "string"),
  };
}
export function sessionPayloadJson(payload: SessionPayload): Json {
  return payload as unknown as Json;
}
