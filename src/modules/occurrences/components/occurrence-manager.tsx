"use client";
import Link from "next/link";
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
  error,
}: Props) {
  const zh = locale === "zh";
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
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
  const run = (work: () => Promise<void>) => {
    if (pending || error) return;
    startTransition(async () => {
      try {
        await work();
      } catch {
        setFeedback(
          label(
            "Connection interrupted. Check the list before retrying.",
            "连接中断，请核对列表后再重试。",
          ),
        );
      }
    });
  };
  const submit = (
    sessionId: string,
    formData: FormData,
    form: HTMLFormElement,
    occurrence?: OccurrenceRow,
  ) => {
    setFeedback(null);
    run(async () => {
      const result = occurrence
        ? await updateOccurrence(
            occurrence.id,
            providerId,
            occurrence.updated_at,
            formData,
          )
        : await createOccurrence(sessionId, providerId, formData);
      setFeedback(
        result.status === "overlap"
          ? label(
              "Teacher already scheduled. Check other campuses.",
              "教师排班冲突，请检查其他校区。",
            )
          : result.status === "success"
            ? label("Class date saved.", "上课场次已保存。")
            : result.status === "conflict"
              ? label(
                  "This occurrence changed. Reload before saving.",
                  "此日程已被修改，请刷新后重试。",
                )
              : label("Occurrence could not be saved.", "无法保存日程。"),
      );
      if (result.status === "success") {
        if (!occurrence) form.reset();
        setEditingId(null);
      }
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
          defaultValue={
            occurrence
              ? (occurrence.location_id ?? "")
              : allowedLocations.length === 1 &&
                  allowedLocations[0].status === "active"
                ? allowedLocations[0].id
                : ""
          }
          className="border-border rounded-md border p-2"
        >
          <option value="">{label("No location", "无地点")}</option>
          {allowedLocations
            .filter(
              (l) => l.status === "active" || occurrence?.location_id === l.id,
            )
            .map((location) => (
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
        {label("Occurrences", "日程")}
      </h2>
      <p className="text-muted mt-1 text-sm">
        {label(
          "Enter local times at the teaching location. Set capacity after saving each class date.",
          "请按上课地点的时区填写起止时间。保存场次后，请继续设置名额。",
        )}
      </p>
      {error ? (
        <p className="text-danger mt-3" role="alert">
          {label("Occurrences could not be loaded.", "无法加载日程。")}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-muted mt-3" role="status">
          {feedback}
        </p>
      ) : null}
      <div className="mt-4 grid gap-4">
        {!error && !sessions.length ? (
          <Link
            className="text-accent underline"
            href={"/provider/" + providerId + "/sessions"}
          >
            {label("Create a session first", "请先创建开课计划")} →
          </Link>
        ) : null}
        {sessions.map((session) => (
          <div
            className="border-border rounded-md border p-4"
            key={session.id}
            id={"session-" + session.id}
          >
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
                    {new Date(occurrence.starts_at).toLocaleString(locale, {
                      timeZone: occurrence.timezone,
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    {label(" to ", " 至 ")}
                    {new Date(occurrence.ends_at).toLocaleString(locale, {
                      timeZone: occurrence.timezone,
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    · {occurrence.timezone} · {occurrence.status}
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {occurrence.status === "scheduled" ? (
                      <Link
                        className="text-accent underline"
                        href={
                          "/provider/" +
                          providerId +
                          "/inventory#slot-" +
                          occurrence.id
                        }
                      >
                        {label("Manage capacity", "设置名额")} →
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="underline"
                      disabled={
                        pending ||
                        error ||
                        !!cancelId ||
                        (!!editingId && editingId !== occurrence.id)
                      }
                      onClick={() =>
                        setEditingId(
                          editingId === occurrence.id ? null : occurrence.id,
                        )
                      }
                    >
                      {editingId === occurrence.id
                        ? label("Close editor", "关闭编辑")
                        : label("Edit", "编辑")}
                    </button>
                    {occurrence.status === "scheduled" ? (
                      <button
                        type="button"
                        className="underline"
                        disabled={pending || error || !!editingId}
                        onClick={() =>
                          cancelId !== occurrence.id
                            ? setCancelId(occurrence.id)
                            : run(async () => {
                                const result = await changeOccurrenceStatus(
                                  occurrence.id,
                                  providerId,
                                  occurrence.updated_at,
                                  "cancelled",
                                  label("Cancelled by provider", "提供方取消"),
                                );
                                setFeedback(
                                  result.status === "success"
                                    ? label(
                                        "Class date cancelled. Check affected enrollments.",
                                        "场次已取消，请核对受影响的报名。",
                                      )
                                    : label(
                                        "Cancellation failed. Check the current status.",
                                        "取消失败，请核对最新状态。",
                                      ),
                                );
                                setCancelId(null);
                              })
                        }
                      >
                        {cancelId === occurrence.id
                          ? label("Confirm cancellation", "确认取消此场次")
                          : label("Cancel class", "取消场次")}
                      </button>
                    ) : null}
                    {cancelId === occurrence.id ? (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setCancelId(null)}
                      >
                        {label("Keep class", "保留场次")}
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <form
              hidden={!!editingId}
              onSubmit={(e) => {
                e.preventDefault();
                submit(
                  session.id,
                  new FormData(e.currentTarget),
                  e.currentTarget,
                );
              }}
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
                disabled={pending || error}
              >
                {label("Add occurrence", "添加日程")}
              </button>
            </form>
            {(bySession.get(session.id) ?? []).map((occurrence) =>
              editingId === occurrence.id ? (
                <form
                  key={`${occurrence.id}-edit`}
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(
                      session.id,
                      new FormData(e.currentTarget),
                      e.currentTarget,
                      occurrence,
                    );
                  }}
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
                    disabled={pending || error}
                  >
                    {label("Save occurrence", "保存日程")}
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
