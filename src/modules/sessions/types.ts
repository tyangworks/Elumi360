import { parsePrice, type Price } from "../programs/offer";
import type { Database, Json } from "@/types/database.types";

export type SessionStatus = Database["public"]["Enums"]["session_status"];
export type SessionRow = Database["public"]["Tables"]["sessions"]["Row"];
export type SessionWithLocations = SessionRow &
  Readonly<{ location_ids: readonly string[] }>;
export type SessionPayload = Price &
  Readonly<{
    slug?: string | null;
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
  const price = parsePrice(formData);
  if (!price) return null;
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const slug = text("slug");
  const titleEn = text("title_en");
  const titleZh = text("title_zh");
  if (
    !titleEn ||
    !titleZh ||
    (slug !== null &&
      (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug.toLowerCase()) ||
        slug.length > 120))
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
  const interval = text("recurrence_interval") ?? "1";
  const max = text("recurrence_max_occurrences") ?? "52";
  const weekdays = formData
    .getAll("recurrence_weekdays")
    .filter(
      (value): value is string =>
        typeof value === "string" &&
        [
          "monday",
          "tuesday",
          "wednesday",
          "thursday",
          "friday",
          "saturday",
          "sunday",
        ].includes(value),
    );
  const startTime = text("start_time");
  const endTime = text("end_time");
  const validTime = (value: string | null) =>
    value === null || /^([01]\d|2[0-3]):[0-5]\d$/u.test(value);
  if (
    !validTime(startTime) ||
    !validTime(endTime) ||
    (startTime === null) !== (endTime === null) ||
    (startTime !== null && endTime !== null && startTime >= endTime)
  )
    return null;
  if (frequency === "weekly" && weekdays.length === 0) return null;
  const effectiveFrequency =
    frequency ?? (startTime !== null && endTime !== null ? "once" : null);
  const recurrence: Json = effectiveFrequency
    ? {
        frequency: effectiveFrequency,
        interval: effectiveFrequency === "once" ? 1 : Number(interval),
        max_occurrences: effectiveFrequency === "once" ? 1 : Number(max),
        ...(weekdays.length ? { weekdays } : {}),
        ...(startTime ? { start_time: startTime } : {}),
        ...(endTime ? { end_time: endTime } : {}),
      }
    : {};
  const recurrenceInput = recurrence as {
    frequency?: string;
    interval?: number;
    max_occurrences?: number;
  };
  if (
    effectiveFrequency &&
    (!["weekly", "monthly", "once"].includes(effectiveFrequency) ||
      !Number.isInteger(recurrenceInput.interval) ||
      recurrenceInput.interval! < 1 ||
      recurrenceInput.interval! > 12 ||
      !Number.isInteger(recurrenceInput.max_occurrences) ||
      recurrenceInput.max_occurrences! < 1 ||
      recurrenceInput.max_occurrences! > 52)
  )
    return null;
  return {
    ...price,
    slug: slug?.toLowerCase() ?? null,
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
