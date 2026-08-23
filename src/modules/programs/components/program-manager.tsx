"use client";

import { useState, useTransition } from "react";
import type { Messages } from "@/lib/i18n/messages";
import type { LocationRow } from "@/modules/locations/types";
import type { ProgramWithLocations } from "../types";
import { changeProgramStatus, createProgram, updateProgram } from "../actions";

type Props = {
  providerId: string;
  programs: readonly ProgramWithLocations[];
  locations: readonly LocationRow[];
  categories: readonly { id: string; name_en: string; name_zh: string }[];
  error: boolean;
  locale: string;
  messages: Messages;
};

export function ProgramManager({
  providerId,
  programs,
  locations,
  categories,
  error,
  locale,
  messages,
}: Props) {
  const zh = locale === "zh";
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const label = (en: string, cn: string) => (zh ? cn : en);
  const submit = (data: FormData, program?: ProgramWithLocations) => {
    setFeedback(null);
    startTransition(async () => {
      const result = program
        ? await updateProgram(program.id, providerId, program.updated_at, data)
        : await createProgram(providerId, data);
      setFeedback(
        result.status === "success"
          ? messages.providerLocationSaved
          : result.status === "conflict"
            ? label(
                "This program changed. Reload before saving.",
                "此项目已被修改，请重新加载后保存。",
              )
            : messages.providerLocationSaveError,
      );
      if (result.status === "success") setEditing(null);
    });
  };
  const fields = (program?: ProgramWithLocations) => {
    const mediaValue = Array.isArray(program?.media)
      ? program.media
          .flatMap((item) =>
            typeof item === "object" &&
            item !== null &&
            "url" in item &&
            typeof item.url === "string"
              ? [item.url]
              : [],
          )
          .join("\n")
      : "";
    return (
      <>
        <label className="grid gap-1 text-sm">
          <span>{label("Activity category", "活动类别")}</span>
          <select
            required
            name="activity_category_id"
            defaultValue={program?.activity_category_id ?? ""}
            className="border-border rounded-md border p-2"
          >
            <option value="">{label("Select a category", "选择类别")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {zh ? c.name_zh : c.name_en}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span>{label("Slug", "标识")}</span>
          <input
            required
            name="slug"
            maxLength={120}
            defaultValue={program?.slug ?? ""}
            className="border-border rounded-md border p-2"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span>{label("English title", "英文标题")}</span>
            <input
              required
              name="title_en"
              maxLength={200}
              defaultValue={program?.title_en ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{label("Chinese title", "中文标题")}</span>
            <input
              required
              name="title_zh"
              maxLength={200}
              defaultValue={program?.title_zh ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          <span>
            {label(
              "Media URLs (one HTTPS URL per line)",
              "媒体网址（每行一个 HTTPS 网址）",
            )}
          </span>
          <textarea
            name="media"
            maxLength={24576}
            defaultValue={mediaValue}
            className="border-border rounded-md border p-2"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span>{label("Short description (EN)", "简短描述（英文）")}</span>
            <textarea
              name="short_description_en"
              maxLength={320}
              defaultValue={program?.short_description_en ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{label("Short description (ZH)", "简短描述（中文）")}</span>
            <textarea
              name="short_description_zh"
              maxLength={320}
              defaultValue={program?.short_description_zh ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span>{label("Minimum age", "最低年龄")}</span>
            <input
              type="number"
              min="0"
              max="120"
              name="age_min"
              defaultValue={program?.age_min ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{label("Maximum age", "最高年龄")}</span>
            <input
              type="number"
              min="0"
              max="120"
              name="age_max"
              defaultValue={program?.age_max ?? ""}
              className="border-border rounded-md border p-2"
            />
          </label>
        </div>
        {locations.length ? (
          <fieldset className="grid gap-2 text-sm">
            <legend>{label("Locations (optional)", "地点（可选）")}</legend>
            {locations.map((location) => (
              <label className="flex items-center gap-2" key={location.id}>
                <input
                  type="checkbox"
                  name="location_ids"
                  value={location.id}
                  defaultChecked={
                    program?.location_ids.includes(location.id) ?? false
                  }
                />
                {location.name}
              </label>
            ))}
          </fieldset>
        ) : (
          <p className="text-muted text-sm">
            {label(
              "This program can be online or service-area based.",
              "此项目可以在线或服务区域提供。",
            )}
          </p>
        )}
      </>
    );
  };
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-labelledby="provider-programs-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="provider-programs-title" className="text-xl font-semibold">
            {label("Programs", "项目")}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {label(
              "Describe published offerings without schedules, seats, or registration.",
              "描述已发布的服务项目，不包含时间表、名额或报名。",
            )}
          </p>
        </div>
        <button
          type="button"
          className="border-border rounded-md border px-3 py-2 text-sm"
          onClick={() => setEditing("new")}
        >
          {label("Create program", "创建项目")}
        </button>
      </div>
      {error ? (
        <p className="text-danger mt-3" role="alert">
          {messages.providerPortalLoadError}
        </p>
      ) : null}
      {feedback ? (
        <p className="text-danger mt-3" role="status">
          {feedback}
        </p>
      ) : null}
      {editing === "new" ? (
        <form
          className="border-border mt-4 grid gap-3 rounded-md border p-4"
          action={(form) => submit(form)}
        >
          {fields()}
          <button
            disabled={pending}
            className="bg-accent text-on-accent rounded-md px-3 py-2"
            type="submit"
          >
            {messages.providerLocationSave}
          </button>
        </form>
      ) : null}
      {!error && programs.length === 0 ? (
        <p className="text-muted mt-4">
          {label("No programs yet.", "暂无项目。")}
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {programs.map((program) => (
            <li
              className="border-border rounded-md border p-4"
              key={program.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {zh ? program.title_zh : program.title_en}
                  </h3>
                  <p className="text-muted text-sm">
                    {zh ? program.title_en : program.title_zh} ·{" "}
                    {program.status}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      setEditing(editing === program.id ? null : program.id)
                    }
                  >
                    {messages.providerLocationEdit}
                  </button>
                  <button
                    type="button"
                    className="underline"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await changeProgramStatus(
                          program.id,
                          providerId,
                          program.updated_at,
                          program.status === "published"
                            ? "draft"
                            : "published",
                        );
                        setFeedback(
                          result.status === "success"
                            ? messages.providerLocationSaved
                            : messages.providerLocationSaveError,
                        );
                      })
                    }
                  >
                    {program.status === "published"
                      ? label("Unpublish", "取消发布")
                      : label("Publish", "发布")}
                  </button>
                </div>
              </div>
              {editing === program.id ? (
                <form
                  className="border-border mt-4 grid gap-3 border-t pt-4"
                  action={(form) => submit(form, program)}
                >
                  {fields(program)}
                  <button
                    disabled={pending}
                    className="bg-accent text-on-accent rounded-md px-3 py-2"
                    type="submit"
                  >
                    {messages.providerLocationSave}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
