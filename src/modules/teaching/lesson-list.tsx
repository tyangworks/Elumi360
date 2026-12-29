"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Locale } from "@/lib/i18n/locales";
import { manageLesson } from "./actions";
import type { Lesson } from "./model";

const text = (locale: Locale) => (en: string, zh: string, fr: string) =>
  locale === "zh" ? zh : locale === "fr" ? fr : en;
const input =
  "border-border bg-surface min-h-11 max-w-full min-w-0 rounded-lg border px-2 text-sm";
const button =
  "border-border hover:bg-surface-muted min-h-11 rounded-lg border px-3 text-sm font-semibold disabled:opacity-50";
const primary =
  "bg-accent text-on-accent min-h-11 rounded-lg px-3 text-sm font-semibold disabled:opacity-50";
type Props = { lessons: Lesson[]; provider?: string; locale: Locale };
export function LessonList({ lessons, provider, locale }: Props) {
  const t = text(locale);
  const [query, search] = useState("");
  const [scope, filter] = useState("all");
  const shown = lessons.filter(
    (l) =>
      (scope === "all" ||
        (scope === "pending" && l.pending) ||
        (scope === "open" && l.editable && !l.teacherInvite) ||
        (scope === "attendance" && l.checkable)) &&
      [
        l.course,
        l.courseZh,
        l.title,
        l.titleZh,
        l.organization,
        l.campus,
        l.teacher,
        l.start,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="space-y-4">
      {provider ? (
        <div className="bg-surface-muted space-y-3 rounded-xl p-4 text-sm">
          <p>
            {t(
              "Choose a regular teacher for a class and campus, or change one lesson. Substitutions and time changes notify enrolled families in their inbox.",
              "按班次和校区设置主讲，或单独调整一次课。代课和调课会向报名及候补家庭发送站内通知。",
              "Choisissez un enseignant par groupe et lieu ou par séance. Les remplacements et changements sont signalés aux familles.",
            )}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              className="text-accent underline"
              href={"/provider/" + provider + "/team"}
            >
              {t("Invite teachers", "邀请教师", "Inviter")}
            </Link>
            <Link
              className="text-accent underline"
              href={"/provider/" + provider + "/occurrences"}
            >
              {t("Manage class dates", "维护课次", "Gérer les séances")}
            </Link>
          </div>
        </div>
      ) : null}
      {lessons.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <input
            className={input + " min-w-40 flex-1"}
            type="search"
            aria-label={t("Search lessons", "搜索课次", "Rechercher")}
            placeholder={t(
              "Course, campus or date",
              "课程、校区或日期",
              "Cours, lieu ou date",
            )}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {provider ? (
            <select
              className={input}
              aria-label={t("Filter", "筛选", "Filtrer")}
              value={scope}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="all">
                {t("All lessons", "全部课次", "Toutes")}
              </option>
              <option value="pending">
                {t("Leave requests", "待处理请假", "Congés")} (
                {lessons.filter((l) => l.pending).length})
              </option>
              <option value="open">
                {t("Unassigned", "未排教师", "Sans enseignant")}
              </option>
              <option value="attendance">
                {t("Attendance", "签到", "Présences")}
              </option>
            </select>
          ) : null}
        </div>
      ) : null}
      {!shown.length ? (
        <p className="text-muted py-4 text-sm">
          {!provider && !lessons.length
            ? t(
                "No personal assignments. Check the campus schedule below.",
                "暂无个人授课安排，可查看下方校区课表。",
                "Aucune séance attribuée.",
              )
            : t("No matching lessons.", "暂无匹配课次。", "Aucune séance.")}
        </p>
      ) : null}
      {shown.map((l) => (
        <LessonCard key={l.id} lesson={l} locale={locale} provider={provider} />
      ))}
    </div>
  );
}

function LessonCard({
  lesson: l,
  locale,
  provider,
}: {
  lesson: Lesson;
  locale: Locale;
  provider?: string;
}) {
  const t = text(locale);
  const [pending, start] = useTransition();
  const [result, report] = useState("");
  const router = useRouter();
  const copy: Record<string, string> = {
    saved: t("Saved", "已保存", "Enregistré"),
    credits: t(
      "No credit available for this correction. Check the student's reservations.",
      "本次更正需要额外课时，请先核对学员的课时余额和预约。",
      "Crédit insuffisant pour cette correction. Vérifiez les réservations.",
    ),
    overlap: t(
      "Teacher already booked at this time. Check other campuses or choose another teacher.",
      "教师在此时段已有课，请检查其他校区或改选教师。",
      "Enseignant déjà réservé à cette heure.",
    ),
    stale: t(
      "This lesson changed. Review the refreshed details.",
      "课次已发生变化，请核对刷新后的内容。",
      "La séance a changé. Vérifiez les données.",
    ),
    denied: t(
      "Check teacher and campus access.",
      "请核对教师和校区权限。",
      "Vérifiez les autorisations.",
    ),
    invalid: t(
      "Unable to save. Check lesson status, attendance and local times.",
      "未保存，请检查课次状态、签到记录与当地时间。",
      "Vérifiez les heures, la séance et les présences.",
    ),
    network: t(
      "Connection lost. Refresh to verify.",
      "连接中断，请刷新核对。",
      "Connexion perdue. Actualisez.",
    ),
  };
  function run(action: string, extra: Record<string, unknown> = {}) {
    if (pending) return;
    report("");
    start(async () => {
      try {
        const state = await manageLesson({
          action,
          id: l.id,
          expected: l.expected,
          ...extra,
        });
        report(state);
        router.refresh();
      } catch {
        report("network");
      }
    });
  }
  const labels = {
    present: t("Present", "已签到", "Présent"),
    late: t("Late", "迟到", "Retard"),
    absent: t("Absent", "缺席", "Absent"),
    unmarked: t("Not marked", "未签到", "Non marqué"),
  };
  return (
    <article
      id={"lesson-" + l.id}
      className="dashboard-card min-w-0 scroll-mt-28 space-y-4 p-4 [overflow-wrap:anywhere] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-accent text-sm font-semibold">
            {l.organization} ·{" "}
            {l.campus || t("No campus", "未设校区", "Sans lieu")}
          </p>
          <h3 className="mt-1 text-lg font-bold">
            {(locale === "zh" && l.courseZh) || l.course} ·{" "}
            {(locale === "zh" && l.titleZh) || l.title}
          </h3>
          <p className="mt-1 text-sm tabular-nums">
            {l.start.replace("T", " ")} –{" "}
            {l.end.slice(0, 10) === l.start.slice(0, 10)
              ? l.end.slice(11)
              : l.end.replace("T", " ")}{" "}
            · {l.timezone}
          </p>
        </div>
        <span className="bg-surface-muted rounded-full px-3 py-1 text-sm font-semibold">
          {l.state === "cancelled"
            ? t("Cancelled", "已取消", "Annulée")
            : l.pending
              ? t("Leave pending", "请假待处理", "Congé demandé")
              : l.state === "completed"
                ? t("Completed", "已完成", "Terminée")
                : l.override
                  ? t("Single lesson", "单次安排", "Séance unique")
                  : l.teacherInvite
                    ? t("Regular teacher", "班次主讲", "Titulaire")
                    : t("Unassigned", "未排教师", "Sans enseignant")}
        </span>
      </div>
      {l.teacher ? (
        <p className="text-sm break-all">
          {t("Teacher", "授课教师", "Enseignant")} · {l.teacher}
        </p>
      ) : null}
      <fieldset disabled={pending} className="min-w-0 space-y-3">
        {!provider && l.editable ? (
          <div className="space-y-2">
            <p className="text-muted text-sm">
              {t(
                "You remain scheduled until a replacement is confirmed.",
                "代课确认前，您仍需负责本课次。",
                "Vous restez responsable avant confirmation du remplacement.",
              )}
            </p>
            <button
              className={button}
              onClick={() => run(l.pending ? "withdraw" : "leave")}
            >
              {l.pending
                ? t("Withdraw request", "撤回请假", "Retirer la demande")
                : t("Request leave", "申请请假", "Demander un congé")}
            </button>
          </div>
        ) : null}
        {provider && l.editable ? (
          <>
            {l.choices.length ? (
              <form
                className="min-w-0 space-y-2"
                key={l.expected}
                onSubmit={(e) => {
                  e.preventDefault();
                  const submitter = (e.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement | null;
                  if (!submitter) return;
                  run(submitter.value, {
                    target: new FormData(e.currentTarget).get("teacher"),
                  });
                }}
              >
                <select
                  className={input + " w-full"}
                  name="teacher"
                  aria-label={t("Choose teacher", "选择教师", "Choisir")}
                  required
                  defaultValue=""
                >
                  <option value="">
                    {t(
                      "Choose authorized teacher",
                      "选择校区授权教师",
                      "Choisir un enseignant",
                    )}
                  </option>
                  {l.choices
                    .filter((c) => !l.pending || c.id !== l.teacherInvite)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.id === l.lead ? " ★" : ""}
                      </option>
                    ))}
                </select>
                <div className="flex flex-wrap gap-2">
                  {!l.pending ? (
                    <button className={primary} value="lead">
                      {t(
                        "Set class teacher",
                        "设为班次主讲",
                        "Définir le titulaire",
                      )}
                    </button>
                  ) : null}
                  <button
                    className={l.pending ? primary : button}
                    value="assign"
                  >
                    {l.pending
                      ? t(
                          "Approve with substitute",
                          "批准请假并安排代课",
                          "Accepter et remplacer",
                        )
                      : t("Assign this lesson", "仅安排本次课", "Cette séance")}
                  </button>
                </div>
                <p className="text-muted text-xs">
                  {t(
                    "★ Class teacher applies to this campus and class, including new dates. Single lessons and pending requests are preserved.",
                    "★ 主讲安排适用于此校区该班次的未结束及新增课次，保留单次安排和待处理请假。",
                    "★ Titulaire de ce groupe sur ce lieu, y compris les nouvelles dates. Exceptions et congés préservés.",
                  )}
                </p>
              </form>
            ) : (
              <p className="text-muted text-sm">
                {t(
                  "Assign a campus and invite a teacher first.",
                  "请先设置校区并邀请教师。",
                  "Choisissez un lieu et invitez un enseignant.",
                )}
              </p>
            )}
            {l.pending ? (
              <button className={button} onClick={() => run("decline")}>
                {t("Decline leave", "驳回请假", "Refuser")}
              </button>
            ) : l.teacherInvite ? (
              <button
                className={button}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "Unassign this lesson?",
                        "解除本节授课安排？",
                        "Retirer cette affectation ?",
                      ),
                    )
                  )
                    run("clear");
                }}
              >
                {t("Unassign lesson", "解除本节安排", "Retirer")}
              </button>
            ) : null}
            <details>
              <summary className="text-accent cursor-pointer py-2 text-sm font-semibold">
                {t("Reschedule", "调课", "Déplacer")}
              </summary>
              <form
                key={l.start + l.end}
                className="grid gap-3 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  run("move", {
                    start: data.get("start"),
                    end: data.get("end"),
                  });
                }}
              >
                {(["start", "end"] as const).map((k) => (
                  <label key={k} className="grid min-w-0 text-sm">
                    {k === "start"
                      ? t("Start", "开始", "Début")
                      : t("End", "结束", "Fin")}{" "}
                    · {l.timezone}
                    <input
                      type="datetime-local"
                      className={input}
                      required
                      name={k}
                      defaultValue={l[k]}
                    />
                  </label>
                ))}
                <button className={primary}>
                  {t(
                    "Save and notify families",
                    "保存并通知家庭",
                    "Enregistrer et prévenir",
                  )}
                </button>
              </form>
            </details>
          </>
        ) : null}
        {provider && l.state !== "cancelled" ? (
          <details>
            <summary className="text-accent cursor-pointer py-2 text-sm font-semibold">
              {t("Attendance", "学员签到", "Présences")} ·{" "}
              {l.roster.filter((r) => r.mark !== "unmarked").length}/
              {l.roster.length}
            </summary>
            {!l.checkable ? (
              <p className="text-muted text-sm">
                {t(
                  "Opens on the local class date.",
                  "上课当地日期当天开放签到。",
                  "Disponible le jour du cours.",
                )}
              </p>
            ) : null}
            {!l.roster.length ? (
              <p>
                {t(
                  "No confirmed enrollments.",
                  "暂无确认报名。",
                  "Aucune inscription confirmée.",
                )}
              </p>
            ) : null}
            {l.roster.map((r) => (
              <div
                key={r.id}
                className="border-border flex flex-wrap items-center justify-between gap-2 border-t py-3"
              >
                <p>
                  {r.name} × {r.quantity} · {labels[r.mark]}
                </p>
                {l.checkable ? (
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(labels) as Array<keyof typeof labels>)
                      .filter((k) => k !== r.mark)
                      .map((k) => (
                        <button
                          key={k}
                          className={button}
                          onClick={() =>
                            run(k, { target: r.id, previous: r.mark })
                          }
                        >
                          {labels[k]}
                        </button>
                      ))}
                  </div>
                ) : null}
              </div>
            ))}
          </details>
        ) : null}
      </fieldset>
      {result ? (
        <p
          role={result === "saved" ? "status" : "alert"}
          className="text-sm font-semibold"
        >
          {copy[result]}
        </p>
      ) : null}
    </article>
  );
}
