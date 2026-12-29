"use client";
import { OfferFields } from "./offer-fields";
import { kinds, type Kind, priceLabel } from "../offer";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Messages } from "@/lib/i18n/messages";
import type { LocationRow } from "@/modules/locations/types";
import type { ProgramWithLocations } from "../types";
import {
  changeFreeEnrollment,
  changeProgramStatus,
  createProgram,
  updateProgram,
} from "../actions";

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
  const [pricing, setPricing] = useState<ProgramWithLocations>();
  const [source, setSource] = useState<ProgramWithLocations>();
  const [search, setSearch] = useState("");
  const visible = programs.filter((p) =>
    [p.title_en, p.title_zh, p.skill_level].some((t) =>
      t?.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const label = (en: string, cn: string) => (zh ? cn : en);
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
  const submit = (data: FormData, program?: ProgramWithLocations) => {
    setFeedback(null);
    run(async () => {
      const result = program
        ? await updateProgram(program.id, providerId, program.updated_at, data)
        : await createProgram(providerId, data);
      setFeedback(
        result.status === "success"
          ? label("Program saved.", "课程已保存。")
          : result.status === "conflict"
            ? label(
                "This program changed. Reload before saving.",
                "此课程已被修改，请重新加载后保存。",
              )
            : label(
                "Could not save the program. Check the category, ages and HTTPS links.",
                "无法保存课程，请检查分类、价格和年龄。已有报名后请保留课程形式。",
              ),
      );
      if (result.status === "success") {
        setEditing(null);
        setSearch("");
        setSource(undefined);
      }
    });
  };
  const cancel = (
    <button
      type="button"
      disabled={pending || error}
      className="underline"
      onClick={() => {
        setEditing(null);
        setFeedback(null);
      }}
    >
      {label("Cancel", "取消")}
    </button>
  );
  const fields = (program?: ProgramWithLocations, copy = false) => {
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
        <OfferFields zh={zh} offer={copy ? undefined : program} />
        {program && !copy ? (
          <input type="hidden" name="slug" value={program.slug} />
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span>{label("English title", "英文标题")}</span>
            <input
              required
              name="title_en"
              maxLength={200}
              defaultValue={copy ? "" : (program?.title_en ?? "")}
              className="border-border rounded-md border p-2"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{label("Chinese title", "中文标题")}</span>
            <input
              required
              name="title_zh"
              maxLength={200}
              defaultValue={copy ? "" : (program?.title_zh ?? "")}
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
        <div className="grid gap-3 sm:grid-cols-2">
          {(["description_en", "description_zh"] as const).map((key) => (
            <label key={key} className="grid gap-1 text-sm">
              {key === "description_en"
                ? label("Full description (EN)", "课程详情（英文）")
                : label("Full description (ZH)", "课程详情（中文）")}
              <textarea
                className="border-border rounded-md border p-2"
                rows={4}
                maxLength={5000}
                name={key}
                defaultValue={program?.[key] ?? ""}
              />
            </label>
          ))}
        </div>
        <label className="grid gap-1 text-sm">
          {label("Skill level", "技能等级")}
          <input
            className="border-border rounded-md border p-2"
            name="skill_level"
            defaultValue={program?.skill_level ?? ""}
          />
        </label>
        {locations.length ? (
          <fieldset className="grid gap-2 text-sm">
            <legend>{label("Locations (optional)", "地点（可选）")}</legend>
            {locations
              .filter(
                (location) =>
                  location.status === "active" ||
                  program?.location_ids.includes(location.id),
              )
              .map((location) => (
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
              "此课程可以在线或服务区域提供。",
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
            {label("Programs", "课程")}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {label(
              "Describe your services here. Add sessions, dates and capacity separately.",
              "先维护服务项目或课程介绍，再添加开课计划、场次与名额。",
            )}
          </p>
        </div>
        <button
          type="button"
          disabled={pending || !!editing || !!pricing || error}
          className="border-border rounded-md border px-3 py-2 text-sm"
          onClick={() => {
            setSource(undefined);
            setFeedback(null);
            setEditing("new");
          }}
        >
          {label("Create program", "创建课程")}
        </button>
      </div>
      {error ? (
        <p className="text-danger mt-3" role="alert">
          {messages.providerPortalLoadError}
        </p>
      ) : null}
      {feedback ? (
        <p className="bg-surface-muted mt-3 rounded-lg p-3" role="status">
          {feedback}
        </p>
      ) : null}
      {editing === "new" ? (
        <form
          className="border-border mt-4 grid gap-3 rounded-md border p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pending) submit(new FormData(e.currentTarget));
          }}
        >
          {source ? (
            <p>
              {label(
                "Enter new titles. Prices, sessions and bookings are not copied.",
                "请填写新标题。价格、开课计划和报名记录不会复制。",
              )}
            </p>
          ) : null}
          {fields(source, true)}
          <button
            disabled={pending || error}
            className="bg-accent text-on-accent rounded-md px-3 py-2"
            type="submit"
          >
            {label("Save program", "保存课程")}
          </button>
          {cancel}
        </form>
      ) : null}
      {programs.length > 0 && !editing ? (
        <input
          type="search"
          aria-label={label("Search programs", "搜索课程")}
          className="border-border mt-4 w-full rounded-md border p-3"
          placeholder={label(
            "Search by title or level",
            "按课程标题或等级搜索",
          )}
          disabled={!!pricing}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      ) : null}
      {!error && programs.length > 0 && !visible.length ? (
        <p>{label("No matching programs.", "未找到匹配课程。")}</p>
      ) : null}
      {!error && programs.length === 0 ? (
        <p className="text-muted mt-4">
          {label("No programs yet.", "暂无课程。")}
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {visible.map((program) => (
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
                    {
                      {
                        published: label("Published", "已发布"),
                        draft: label("Draft", "草稿"),
                        active: label("Active", "已启用"),
                        archived: label("Archived", "已归档"),
                      }[program.status]
                    }
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={pending || !!editing || !!pricing || error}
                    className="underline"
                    onClick={() => {
                      setSource(program);
                      setFeedback(null);
                      setEditing("new");
                      requestAnimationFrame(() =>
                        document
                          .querySelector<HTMLInputElement>(
                            "#provider-programs-title",
                          )
                          ?.closest("section")
                          ?.querySelector<HTMLInputElement>(
                            "input[name=title_en]",
                          )
                          ?.focus(),
                      );
                    }}
                  >
                    {label("Copy program", "复制课程")}
                  </button>
                  <button
                    type="button"
                    disabled={pending || !!editing || !!pricing || error}
                    className="underline"
                    onClick={() =>
                      setEditing(editing === program.id ? null : program.id)
                    }
                  >
                    {label("Edit program", "编辑课程")}
                  </button>
                  <button
                    type="button"
                    disabled={pending || !!editing || !!pricing || error}
                    className="underline"

                    onClick={() =>
                      run(async () => {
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
                            ? label("Program saved.", "课程已保存。")
                            : label(
                                "Could not save the program. Check the category, ages and HTTPS links.",
                                "无法保存课程，请检查分类、价格和年龄。已有报名后请保留课程形式。",
                              ),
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
              <div className="bg-surface-muted my-3 space-y-2 rounded-lg p-3 text-sm">
                <p>
                  {kinds[program.course_kind as Kind]?.[zh ? 0 : 1]}{" "}
                  {program.pack_size ? `× ${program.pack_size}` : ""} ·{" "}
                  {program.price_cents === null
                    ? label(
                        "Edit this program to set a default price, or price each session separately.",
                        "点击编辑设置课程费用，也可在开课计划里单独定价。",
                      )
                    : program.price_cents === 0
                      ? label("Default: free enrollment", "默认免费报名")
                      : priceLabel(program, zh)}
                </p>
                {pricing?.id === program.id ? (
                  <div className="space-y-2">
                    <p>
                      {pricing.price_cents === null
                        ? label(
                            "Allow free enrollment for all sessions without their own price? Existing bookings are unchanged.",
                            "确认所有未单独定价的开课计划都允许免费报名？已有报名不变。",
                          )
                        : label(
                            "Pause new enrollments without a session price? Existing bookings are unchanged.",
                            "取消默认免费后，未单独定价的计划将暂停新报名。已有报名不变。",
                          )}
                    </p>
                    <div className="flex gap-4">
                      <button
                        className="text-accent underline"
                        type="button"
                        disabled={pending || error}
                        onClick={() =>
                          run(async () => {
                            const result = await changeFreeEnrollment(
                              pricing.id,
                              providerId,
                              pricing.updated_at,
                              pricing.price_cents === null,
                            );
                            setPricing(undefined);
                            setFeedback(
                              result.status === "success"
                                ? label(
                                    "Enrollment setting saved.",
                                    "报名设置已保存。",
                                  )
                                : label(
                                    "Could not save. Reload and check the current price.",
                                    "设置未保存，请刷新并核对当前价格。",
                                  ),
                            );
                          })
                        }
                      >
                        {label("Confirm change", "确认更改")}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setPricing(undefined)}
                      >
                        {label("Cancel", "取消")}
                      </button>
                    </div>
                  </div>
                ) : program.price_cents === null ||
                  program.price_cents === 0 ? (
                  <button
                    className="text-accent underline"
                    type="button"
                    disabled={pending || !!editing || !!pricing || error}
                    onClick={() => {
                      setPricing(program);
                      setFeedback(null);
                    }}
                  >
                    {program.price_cents === null
                      ? label("Set free enrollment", "设置免费报名")
                      : label("Remove free default", "取消默认免费")}
                  </button>
                ) : null}
              </div>
              <Link
                href={
                  "/provider/" + providerId + "/sessions#program-" + program.id
                }
                className="text-accent underline"
              >
                {label("Manage sessions", "管理开课计划")} →
              </Link>
              {editing === program.id ? (
                <form
                  className="border-border mt-4 grid gap-3 border-t pt-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!pending)
                      submit(new FormData(e.currentTarget), program);
                  }}
                >
                  {fields(program)}
                  <button
                    disabled={pending || error}
                    className="bg-accent text-on-accent rounded-md px-3 py-2"
                    type="submit"
                  >
                    {label("Save program", "保存课程")}
                  </button>
                  {cancel}
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
