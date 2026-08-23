"use client";
import { useState, useTransition } from "react";
import type { Messages } from "@/lib/i18n/messages";
import type { LocationRow } from "@/modules/locations/types";
import type { SessionWithLocations } from "@/modules/sessions/types";
import { changeOccurrenceStatus, createOccurrence } from "../actions";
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
  const label = (en: string, cn: string) => (zh ? cn : en);
  const bySession = new Map<string, OccurrenceRow[]>();
  for (const occurrence of occurrences)
    bySession.set(occurrence.session_id, [
      ...(bySession.get(occurrence.session_id) ?? []),
      occurrence,
    ]);
  const submit = (sessionId: string, formData: FormData) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await createOccurrence(sessionId, providerId, formData);
      setFeedback(
        result.status === "success"
          ? messages.providerLocationSaved
          : label("Occurrence could not be saved.", "无法保存活动日期。"),
      );
    });
  };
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
                </li>
              ))}
            </ul>
            <form
              action={(formData) => submit(session.id, formData)}
              className="mt-3 grid gap-2 sm:grid-cols-2"
            >
              <label className="grid gap-1 text-sm">
                <span>
                  {label("Start (local wall time)", "开始（当地时间）")}
                </span>
                <input
                  required
                  type="datetime-local"
                  name="starts_at"
                  className="border-border rounded-md border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span>
                  {label("End (local wall time)", "结束（当地时间）")}
                </span>
                <input
                  required
                  type="datetime-local"
                  name="ends_at"
                  className="border-border rounded-md border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span>{label("IANA timezone", "IANA 时区")}</span>
                <input
                  required
                  name="timezone"
                  defaultValue="America/Toronto"
                  className="border-border rounded-md border p-2"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span>{label("Location", "地点")}</span>
                <select
                  name="location_id"
                  className="border-border rounded-md border p-2"
                >
                  <option value="">{label("No location", "无地点")}</option>
                  {locations
                    .filter((location) =>
                      session.location_ids.includes(location.id),
                    )
                    .map((location) => (
                      <option value={location.id} key={location.id}>
                        {location.name}
                      </option>
                    ))}
                </select>
              </label>
              <button
                className="border-border rounded-md border px-3 py-2 text-sm underline sm:col-span-2"
                type="submit"
                disabled={pending}
              >
                {label("Add occurrence", "添加活动日期")}
              </button>
            </form>
          </div>
        ))}
      </div>
    </section>
  );
}
