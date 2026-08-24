"use client";
import { useState, useTransition } from "react";
import type { Messages } from "@/lib/i18n/messages";
import type { LocationRow } from "@/modules/locations/types";
import type { SessionWithLocations } from "@/modules/sessions/types";
import {
  changeOccurrenceStatus,
  createOccurrence,
  updateOccurrence,
} from "../actions";
import type { OccurrenceRow } from "../types";

type Props = {
  providerId: string;
  sessions: readonly SessionWithLocations[];
  occurrences: readonly OccurrenceRow[];
  locations: readonly LocationRow[];
  locale: string;
  messages: Messages;
  error: boolean;
};

export function OccurrenceManager({
  providerId,
  sessions,
  occurrences,
  locations,
  locale,
  messages,
  error,
}: Props) {
  const zh = locale === "zh";
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const label = (en: string, cn: string) => (zh ? cn : en);
  const bySession = new Map<string, OccurrenceRow[]>();
  for (const occurrence of occurrences)
    bySession.set(occurrence.session_id, [
      ...(bySession.get(occurrence.session_id) ?? []),
      occurrence,
    ]);
  const wallClockValue = (value: string, timezone: string) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(value));
    const get = (name: string) =>
      parts.find((part) => part.type === name)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
  };
  const submit = (
    sessionId: string,
    formData: FormData,
    occurrence?: OccurrenceRow,
  ) => {
    setFeedback(null);
    startTransition(async () => {
      const result = occurrence
        ? await updateOccurrence(
            occurrence.id,
            providerId,
            occurrence.updated_at,
            formData,
          )
        : await createOccurrence(sessionId, providerId, formData);
      setFeedback(
        result.status === "success"
          ? messages.providerLocationSaved
          : result.status === "conflict"
            ? label(
                "This occurrence changed. Reload before saving.",
                "此活动日期已被修改，请刷新后重试。",
              )
            : label("Occurrence could not be saved.", "无法保存活动日期。"),
      );
      if (result.status === "success") setEditingId(null);
    });
  };
  const fields = (occurrence?: OccurrenceRow, allowedLocations = locations) => (
    <>
      <label className="grid gap-1 text-sm">
        <span>{label("Start (local wall time)", "开始（当地时间）")}</span>
        <input
          required
          type="datetime-local"
          name="starts_at"
          defaultValue={
            occurrence
              ? wallClockValue(occurrence.starts_at, occurrence.timezone)
              : undefined
          }
          className="border-border rounded-md border p-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span>{label("End (local wall time)", "结束（当地时间）")}</span>
        <input
          required
          type="datetime-local"
          name="ends_at"
          defaultValue={
            occurrence
              ? wallClockValue(occurrence.ends_at, occurrence.timezone)
              : undefined
          }
          className="border-border rounded-md border p-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span>{label("IANA timezone", "IANA 时区")}</span>
        <input
          required
          name="timezone"
          defaultValue={occurrence?.timezone ?? "America/Toronto"}
          className="border-border rounded-md border p-2"
        />
      </label>
      <label className="grid gap-1 text-sm">
        <span>{label("Location", "地点")}</span>
        <select
          name="location_id"
          defaultValue={occurrence?.location_id ?? ""}
          className="border-border rounded-md border p-2"
        >
          <option value="">{label("No location", "无地点")}</option>
          {allowedLocations.map((location) => (
            <option value={location.id} key={location.id}>
              {location.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-labelledby="provider-occurrences-title"
    >
      <h2 id="provider-occurrences-title" className="text-xl font-semibold">
        {label("Occurrences", "活动日期")}
      </h2>
      <p className="text-muted mt-1 text-sm">
        {label(
          "Dated events with explicit timezone. No capacity, booking, attendance, or payment is represented.",
          "带有明确时区的具体活动日期。不代表名额、预订、出席或付款。",
        )}
      </p>
      {error ? (
        <p className="text-danger mt-3" role="alert">
          {label("Occurrences could not be loaded.", "无法加载活动日期。")}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-muted mt-3" role="status">
          {feedback}
        </p>
      ) : null}
      <div className="mt-4 grid gap-4">
        {sessions.map((session) => (
          <div className="border-border rounded-md border p-4" key={session.id}>
            <h3 className="font-semibold">
              {zh ? session.title_zh : session.title_en}
            </h3>
            <ul className="mt-2 grid gap-2 text-sm">
              {(bySession.get(session.id) ?? []).map((occurrence) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-2"
                  key={occurrence.id}
                >
                  <span>
                    {new Date(occurrence.starts_at).toLocaleString(locale)} ·{" "}
                    {occurrence.timezone} · {occurrence.status}
                  </span>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="underline"
                      onClick={() =>
                        setEditingId(
                          editingId === occurrence.id ? null : occurrence.id,
                        )
                      }
                    >
                      {label("Edit", "编辑")}
                    </button>
                    {occurrence.status === "scheduled" ? (
                      <button
                        type="button"
                        className="underline"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await changeOccurrenceStatus(
                              occurrence.id,
                              providerId,
                              occurrence.updated_at,
                              "cancelled",
                              label("Cancelled by provider", "提供方取消"),
                            );
                          })
                        }
                      >
                        {label("Cancel", "取消")}
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <form
              action={(formData) => submit(session.id, formData)}
              className="mt-3 grid gap-2 sm:grid-cols-2"
            >
              {fields(
                undefined,
                locations.filter((location) =>
                  session.location_ids.includes(location.id),
                ),
              )}
              <button
                className="border-border rounded-md border px-3 py-2 text-sm underline sm:col-span-2"
                type="submit"
                disabled={pending}
              >
                {label("Add occurrence", "添加活动日期")}
              </button>
            </form>
            {(bySession.get(session.id) ?? []).map((occurrence) =>
              editingId === occurrence.id ? (
                <form
                  key={`${occurrence.id}-edit`}
                  action={(formData) =>
                    submit(session.id, formData, occurrence)
                  }
                  className="border-border mt-3 grid gap-2 rounded-md border p-3 sm:grid-cols-2"
                >
                  {fields(
                    occurrence,
                    locations.filter((location) =>
                      session.location_ids.includes(location.id),
                    ),
                  )}
                  <button
                    className="border-border rounded-md border px-3 py-2 text-sm underline sm:col-span-2"
                    type="submit"
                    disabled={pending}
                  >
                    {label("Save occurrence", "保存活动日期")}
                  </button>
                </form>
              ) : null,
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
