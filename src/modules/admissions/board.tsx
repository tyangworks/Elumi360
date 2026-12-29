"use client";
import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { InquiryReplyForm } from "@/modules/inquiries/components/inquiry-form";
import { save } from "./actions";
import { type Data, stage, warning } from "./model";
const input =
  "block min-h-11 w-full min-w-0 rounded-lg border bg-transparent p-2";
function Editor({
  org,
  family = null,
  revision,
  zh,
  children,
  label,
}: {
  org: string;
  family?: string | null;
  revision: string;
  zh: boolean;
  children: ReactNode;
  label: string;
}) {
  const [busy, start] = useTransition(),
    [ok, setOk] = useState<boolean | null>(null),
    router = useRouter();
  return (
    <form
      className="grid min-w-0 gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        setOk(null);
        start(async () => {
          try {
            const result = await save(org, family, revision, data);
            setOk(result);
            if (result) {
              if (family) form.reset();
              router.refresh();
            }
          } catch {
            setOk(false);
          }
        });
      }}
    >
      <fieldset disabled={busy} className="grid min-w-0 gap-3">
        {children}
        <button className="bg-accent min-h-11 rounded-lg px-4 font-semibold text-white disabled:opacity-60">
          {busy ? "…" : label}
        </button>
      </fieldset>
      {ok !== null && (
        <p role="status">
          {ok
            ? zh
              ? "已保存"
              : "Saved"
            : zh
              ? "未保存。请检查输入、名额和权限，刷新后重试。"
              : "Not saved. Check fields, availability and permissions, then refresh."}
        </p>
      )}
    </form>
  );
}
export function Board({
  org,
  locale,
  data,
}: {
  org: string;
  locale: string;
  data: Data;
}) {
  const zh = locale === "zh",
    t = (cn: string, en: string) => (zh ? cn : en);
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  const labels = {
    all: t("全部家庭", "All families"),
    open: t("待回复", "Unanswered"),
    due: t("今日及逾期跟进", "Follow-up due"),
    trial: t("已约试听", "Trial booked"),
    attended: t("已试听", "Trial attended"),
    regular: t("正式学员", "Regular"),
    converted: t("试听转正", "Converted"),
    renew: t("续费提醒", "Renewal"),
    closed: t("已结束跟进", "Closed"),
    waiting: t("候补", "Waitlisted"),
    absent: t("缺席", "Absent"),
    inactive: t("暂无有效报名", "Inactive"),
    frozen: t("冻结", "Frozen"),
    low: t("剩余不足", "Low balance"),
    expired: t("已到期", "Expired"),
    expiry: t("即将到期", "Expiring"),
  };
  const statuses: Record<string, string> = {
    confirmed: "已确认",
    cancelled: "已取消",
    waitlisted: "候补",
    pending_payment: "待支付",
    present: "出席",
    late: "迟到",
    absent: "缺席",
    unmarked: "未点名",
    excused: "请假",
  };
  const translate = (value: string) =>
    zh ? (statuses[value] ?? value) : value.replaceAll("_", " ");
  const rules = data.settings,
    base = "/provider/" + org;
  const date = (s: string) =>
    new Intl.DateTimeFormat(zh ? "zh-CN" : "en-CA", {
      timeZone: "America/Toronto",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(s)) + " ET";
  const rows = data.families
    .map((f) => {
      const last = f.events[0],
        tags = new Set<string>(["all"]);
      if (f.inquiries.some((i) => !i.reply)) tags.add("open");
      if (last?.closed) tags.add("closed");
      else if (last?.due && last.due <= data.today) tags.add("due");
      for (const child of f.students) {
        const status = stage(child.lessons);
        tags.add(status);
        if (status === "converted") tags.add("regular");
        if (
          child.lessons.some(
            (l) =>
              l.trial &&
              l.status === "confirmed" &&
              (!l.mark || l.mark === "unmarked"),
          )
        )
          tags.add("trial");
        if (
          child.packs.some((p) => {
            const w = warning(p, rules);
            return w && w !== "frozen";
          })
        )
          tags.add("renew");
      }
      return { f, last, tags };
    })
    .filter(({ f }) =>
      [
        f.id.slice(0, 8),
        ...f.inquiries.map((i) => i.subject),
        ...f.students.flatMap((c) => [
          c.name,
          ...c.lessons.flatMap((l) => [l.course, l.zh]),
        ]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.tags.has("open")) - Number(a.tags.has("open")) ||
        Number(b.tags.has("due")) - Number(a.tags.has("due")),
    );
  return (
    <div className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
      <nav className="flex flex-wrap gap-4 underline">
        <Link href={base + "/enrollments"}>
          {t("全部报名及团体名单", "All enrollments & groups")}
        </Link>
        <Link href={base + "/teaching"}>{t("签到与消课", "Attendance")}</Link>
        <Link href={base + "/teaching#balances"}>
          {t("管理课时包", "Manage packs")}
        </Link>
      </nav>
      {data.owner && (
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer font-semibold">
            {t("续费提醒设置", "Renewal settings")}
          </summary>
          <p className="my-3 text-sm">
            {t(
              "剩余课时或有效期达到阈值时，向家长和机构发送站内通知。留空关闭对应提醒，冻结期间暂停。",
              "In-app reminders go to families and staff at each threshold. Leave blank to disable. Paused while frozen.",
            )}
          </p>
          <Editor
            org={org}
            revision={rules?.revision ?? ""}
            zh={zh}
            label={t("保存提醒", "Save reminders")}
          >
            <label>
              {t("剩余课时不超过", "Lessons remaining at most")}
              <input
                className={input}
                name="low"
                type="number"
                min={0}
                max={100000}
                defaultValue={rules?.low_units ?? ""}
              />
            </label>
            <label>
              {t(
                "到期前天数（0 表示到期时）",
                "Days before expiry (0 for expiry only)",
              )}
              <input
                className={input}
                name="days"
                type="number"
                min={0}
                max={3650}
                defaultValue={rules?.days_left ?? ""}
              />
            </label>
          </Editor>
        </details>
      )}
      <label className="block">
        {t(
          "搜索学员、家庭编号、课程或咨询主题",
          "Find by student, family code, course or inquiry subject",
        )}
        <input
          type="search"
          className={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {Object.entries(labels)
          .slice(0, 12)
          .map(([k, label]) => (
            <button
              key={k}
              aria-pressed={filter === k}
              className="min-h-10 rounded-full border px-3 text-sm aria-pressed:bg-slate-800 aria-pressed:text-white"
              onClick={() => setFilter(k)}
            >
              {label} · {rows.filter((r) => r.tags.has(k)).length}
            </button>
          ))}
      </div>
      {!rows.some((r) => r.tags.has(filter)) && (
        <p>{t("暂无符合条件的家庭。", "No matching families.")}</p>
      )}
      {rows
        .filter((r) => r.tags.has(filter))
        .map(({ f, last, tags }) => (
          <article
            className="min-w-0 space-y-4 rounded-xl border p-4"
            key={f.id}
          >
            <h2 className="font-semibold">
              {t("家庭", "Family")} #{f.id.slice(0, 8)} ·{" "}
              {tags.has("closed")
                ? labels.closed
                : last?.due
                  ? t("下次跟进 ", "Next follow-up ") + last.due + " ET"
                  : t("跟进中", "Open")}
            </h2>
            {f.inquiries.map((i) => (
              <div key={i.id}>
                <h3 className="font-medium">
                  {i.subject} · {date(i.at)}
                </h3>
                <p className="whitespace-pre-wrap">{i.message}</p>
                {i.reply ? (
                  <p>
                    {t("已回复", "Reply")} · {i.reply}
                  </p>
                ) : (
                  <InquiryReplyForm
                    inquiryId={i.id}
                    providerId={org}
                    locale={locale}
                  />
                )}
              </div>
            ))}
            {f.students.map((c) => (
              <section key={c.id} className="space-y-2 border-t pt-3">
                <h3 className="font-semibold">
                  {c.name} · {labels[stage(c.lessons)]}
                </h3>
                {c.packs.map((p, index) => {
                  const w = warning(p, rules);
                  return (
                    <p key={index}>
                      {zh ? p.zh || p.name : p.name} ·{" "}
                      {t("剩余 ", "Remaining ")}
                      {p.units - p.used}/{p.units} · {t("已约 ", "Booked ")}
                      {p.booked} {p.expiry && date(p.expiry)}{" "}
                      <strong>{w && labels[w]}</strong>
                    </p>
                  );
                })}
                <details>
                  <summary>
                    {t("上课与报名记录", "Lesson history")} ({c.lessons.length})
                  </summary>
                  {c.lessons.map((l) => (
                    <p key={l.id}>
                      {date(l.time)} · {zh ? l.zh || l.course : l.course} ·{" "}
                      {l.campus} · {translate(l.status)}{" "}
                      {l.mark && translate(l.mark)}
                    </p>
                  ))}
                </details>
              </section>
            ))}
            <details>
              <summary className="min-h-10 cursor-pointer font-medium">
                {t("跟进记录与课程邀请", "Follow-up & invitations")} (
                {f.events.length})
              </summary>
              {f.events.map((e) => (
                <p key={e.id} className="mb-3 text-sm">
                  {date(e.at)} · {e.closed ? labels.closed : e.due}{" "}
                  {e.slot && t("已邀请", "Invited")} {e.note}
                </p>
              ))}
              <Editor
                org={org}
                family={f.id}
                revision={last?.id ?? ""}
                zh={zh}
                label={t("保存跟进并发送所选邀请", "Save follow-up")}
              >
                <label>
                  {t(
                    "内部备注（仅机构可见，无邀请时必填）",
                    "Private staff note (required without invitation)",
                  )}
                  <textarea className={input} name="note" maxLength={1000} />
                </label>
                <label>
                  {t("下次跟进日期（多伦多）", "Next follow-up (Toronto)")}
                  <input
                    className={input}
                    type="date"
                    name="due"
                    min={data.today}
                  />
                </label>
                <label>
                  {t(
                    "邀请家长确认免费场次（确认后占位）",
                    "Invite to a free session (family must confirm)",
                  )}
                  <select name="slot" className={input}>
                    <option value="">{t("不发送邀请", "No invitation")}</option>
                    {data.slots
                      .filter((s) => !f.events.some((e) => e.slot === s.id))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.trial
                            ? t("试听", "Trial")
                            : t("正式课", "Regular")}{" "}
                          · {zh ? s.zh || s.name : s.name} ·{" "}
                          {zh ? s.sessionZh || s.session : s.session} · {s.time}{" "}
                          · {s.place} · {s.remaining} {t("余位", "left")}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  <input name="closed" type="checkbox" />{" "}
                  {t(
                    "结束跟进（请留空日期和邀请，新增跟进可重开）",
                    "Close without date or invitation. Save another follow-up to reopen.",
                  )}
                </label>
              </Editor>
            </details>
          </article>
        ))}
    </div>
  );
}
