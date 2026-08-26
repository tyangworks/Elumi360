"use client";
import { useState, useTransition } from "react";
import type { Messages } from "@/lib/i18n/messages";
import type { LocationRow } from "@/modules/locations/types";
import type { ProgramWithLocations } from "@/modules/programs/types";
import type { SessionWithLocations } from "../types";
import { changeSessionStatus, createSession, updateSession } from "../actions";

const weekdayOptions = [
  ["monday", "Monday", "星期一"],
  ["tuesday", "Tuesday", "星期二"],
  ["wednesday", "Wednesday", "星期三"],
  ["thursday", "Thursday", "星期四"],
  ["friday", "Friday", "星期五"],
  ["saturday", "Saturday", "星期六"],
  ["sunday", "Sunday", "星期日"],
] as const;

function recurrenceObject(session?: SessionWithLocations) {
  return session?.recurrence &&
    typeof session.recurrence === "object" &&
    !Array.isArray(session.recurrence)
    ? (session.recurrence as Record<string, unknown>)
    : {};
}

function recurrenceValue(
  session: SessionWithLocations | undefined,
  key: string,
  fallback = "",
) {
  const value = recurrenceObject(session)[key];
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : fallback;
}

function recurrenceWeekdays(session?: SessionWithLocations) {
  const value = recurrenceObject(session).weekdays;
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

type Props = {
  providerId: string;
  programs: readonly ProgramWithLocations[];
  locations: readonly LocationRow[];
  sessions: readonly SessionWithLocations[];
  error: boolean;
  locale: string;
  messages: Messages;
};
export function SessionManager({
  providerId,
  programs,
  locations,
  sessions,
  error,
  locale,
  messages,
}: Props) {
  const zh = locale === "zh";
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const label = (en: string, cn: string) => (zh ? cn : en);
  const submit = (
    data: FormData,
    programId: string,
    session?: SessionWithLocations,
  ) => {
    setFeedback(null);
    startTransition(async () => {
      const r = session
        ? await updateSession(session.id, providerId, session.updated_at, data)
        : await createSession(programId, providerId, data);
      setFeedback(
        r.status === "success"
          ? messages.providerLocationSaved
          : r.status === "conflict"
            ? label(
                "This session changed. Reload before saving.",
                "此开课计划已被修改，请刷新后重试。",
              )
            : label("The session could not be saved.", "无法保存开课计划。"),
      );
      if (r.status === "success") setEditing(null);
    });
  };
  const fields = (s?: SessionWithLocations) => (
    <>
      {s ? <input type="hidden" name="slug" value={s.slug} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span>{label("Title (English)", "英文标题")}</span>
          <input
            required
            maxLength={200}
            name="title_en"
            defaultValue={s?.title_en ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{label("Title (简体中文)", "简体中文标题")}</span>
          <input
            required
            maxLength={200}
            name="title_zh"
            defaultValue={s?.title_zh ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{label("Term (English)", "英文学期标签")}</span>
          <input
            name="term_en"
            defaultValue={s?.term_en ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{label("Term (简体中文)", "简体中文学期标签")}</span>
          <input
            name="term_zh"
            defaultValue={s?.term_zh ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{label("Start date", "开始日期")}</span>
          <input
            type="date"
            name="starts_on"
            defaultValue={s?.starts_on ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{label("End date", "结束日期")}</span>
          <input
            type="date"
            name="ends_on"
            defaultValue={s?.ends_on ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
      </div>
      <fieldset className="border-border rounded-md border p-3">
        <legend className="px-1 text-sm">
          {label("Schedule and recurrence", "时间安排和重复")}
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            name="recurrence_frequency"
            defaultValue={
              s?.recurrence &&
              typeof s.recurrence === "object" &&
              s.recurrence !== null &&
              "frequency" in s.recurrence &&
              typeof s.recurrence.frequency === "string"
                ? s.recurrence.frequency
                : ""
            }
            className="border-border rounded-md border p-2"
          >
            <option value="">{label("None", "无")}</option>
            <option value="weekly">{label("Weekly", "每周")}</option>
            <option value="monthly">{label("Monthly", "每月")}</option>
          </select>
          <input
            type="hidden"
            name="recurrence_interval"
            value={recurrenceValue(s, "interval", "1")}
          />
          <input
            type="hidden"
            name="recurrence_max_occurrences"
            value={recurrenceValue(s, "max_occurrences", "52")}
          />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span>{label("Start time", "开始时间")}</span>
            <input
              type="time"
              name="start_time"
              defaultValue={recurrenceValue(s, "start_time")}
              className="border-border rounded-md border p-2"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{label("End time", "结束时间")}</span>
            <input
              type="time"
              name="end_time"
              defaultValue={recurrenceValue(s, "end_time")}
              className="border-border rounded-md border p-2"
            />
          </label>
        </div>
        <fieldset className="mt-3 grid gap-2 text-sm">
          <legend>{label("Weekdays", "星期")}</legend>
          {weekdayOptions.map(([value, en, zhLabel]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="recurrence_weekdays"
                value={value}
                defaultChecked={recurrenceWeekdays(s).includes(value)}
              />
              {label(en, zhLabel)}
            </label>
          ))}
        </fieldset>
        <p className="text-muted mt-2 text-xs">
          {label(
            "Timezone follows the selected Location/provider settings when available; no UTC offset is entered here.",
            "如果可用，时区将遵循所选地点/服务方设置；此处无需输入 UTC 偏移量。",
          )}
        </p>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="text-sm">
          {label("Applicable locations", "适用地点")}
        </legend>
        {locations.map((l) => (
          <label key={l.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="location_ids"
              value={l.id}
              defaultChecked={s?.location_ids.includes(l.id)}
            />
            {l.name}
          </label>
        ))}
      </fieldset>
    </>
  );
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-labelledby="provider-sessions-title"
    >
      <h2 id="provider-sessions-title" className="text-xl font-semibold">
        {label("Sessions", "开课计划")}
      </h2>
      <p className="text-muted mt-1 text-sm">
        {label(
          "Manage schedulable offerings without claiming dates, capacity, booking, or payment.",
          "管理可安排的课程，不代表具体日期、名额、预订或付款。",
        )}
      </p>
      {error ? (
        <p className="text-danger mt-3" role="alert">
          {label("Sessions could not be loaded.", "无法加载开课计划。")}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-danger mt-3" role="status">
          {feedback}
        </p>
      ) : null}
      <div className="mt-4 grid gap-4">
        {programs.map((p) => (
          <div key={p.id} className="border-border rounded-md border p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-semibold">{zh ? p.title_zh : p.title_en}</h3>
              <button
                type="button"
                className="underline"
                onClick={() =>
                  setEditing(editing === `new-${p.id}` ? null : `new-${p.id}`)
                }
              >
                {label("Add session", "添加开课计划")}
              </button>
            </div>
            {editing === `new-${p.id}` ? (
              <form className="mt-3 grid gap-3" action={(d) => submit(d, p.id)}>
                {fields()}
                <button
                  disabled={pending}
                  className="bg-accent text-on-accent rounded-md px-3 py-2"
                  type="submit"
                >
                  {label("Save session", "保存开课计划")}
                </button>
              </form>
            ) : null}
            {sessions
              .filter((s) => s.program_id === p.id)
              .map((s) => (
                <div
                  key={s.id}
                  className="border-border mt-3 rounded-md border p-3"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <strong>{zh ? s.title_zh : s.title_en}</strong>
                      <p className="text-muted text-xs">
                        {s.status}
                        {s.term_en
                          ? ` · ${zh ? (s.term_zh ?? s.term_en) : s.term_en}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="underline"
                        onClick={() =>
                          setEditing(editing === s.id ? null : s.id)
                        }
                      >
                        {label("Edit", "编辑")}
                      </button>
                      <button
                        type="button"
                        className="underline"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            const r = await changeSessionStatus(
                              s.id,
                              providerId,
                              s.updated_at,
                              s.status === "published" ? "draft" : "published",
                            );
                            setFeedback(
                              r.status === "success"
                                ? label(
                                    "Session status saved.",
                                    "开课计划状态已保存。",
                                  )
                                : label(
                                    "Session status could not be saved.",
                                    "无法保存开课计划状态。",
                                  ),
                            );
                          })
                        }
                      >
                        {s.status === "published"
                          ? label("Unpublish", "取消发布")
                          : label("Publish", "发布")}
                      </button>
                    </div>
                  </div>
                  {editing === s.id ? (
                    <form
                      className="mt-3 grid gap-3"
                      action={(d) => submit(d, p.id, s)}
                    >
                      {fields(s)}
                      <button
                        disabled={pending}
                        className="bg-accent text-on-accent rounded-md px-3 py-2"
                        type="submit"
                      >
                        {label("Save session", "保存开课计划")}
                      </button>
                    </form>
                  ) : null}
                </div>
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}
