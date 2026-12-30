"use client";
import { download } from "@/modules/campus/model";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { record } from "./actions";
import { rate, totals, type Report } from "./model";
const control = "min-h-10 max-w-full rounded-lg border bg-transparent px-3";
const tile = "rounded-xl border p-3";
export function Workday({
  org,
  zh,
  data: d,
  campus,
}: {
  org: string;
  zh: boolean;
  data: Report;
  campus: string;
}) {
  const t = (cn: string, en: string) => (zh ? cn : en);
  const router = useRouter(),
    [busy, start] = useTransition(),
    [message, setMessage] = useState("");
  const [queue, setQueue] = useState("today");
  const [missing, onlyMissing] = useState(false);
  const root = "/provider/" + org,
    school = root + "/teaching",
    contacts = root + "/students",
    q = d.tasks;
  const tasks: [string, number, string, string?][] = [
    [t("待回复咨询", "Open inquiries"), q.open, contacts + "?queue=open"],
    [t("到期跟进", "Follow-ups due"), q.due, contacts + "?queue=due"],
    [t("我的到期跟进", "My follow-ups"), q.mine, contacts + "?queue=mine"],
    [t("学员请假", "Student leave"), q.leave, school + "#students"],
    [t("教师请假", "Teacher leave"), q.teacherLeave, "#agenda", "pending"],
    [t("今日课次", "Today's lessons"), q.lessons, "#agenda", "today"],
    [
      t("待点名课次", "Student roll calls"),
      q.attendance,
      "#agenda",
      "rollcall",
    ],
    [t("教师待考勤", "Instructor checks"), q.teachers, "#agenda", "missing"],
  ];
  const queueNames = [
    t("今天", "Today"),
    t("教师请假", "Teacher leave"),
    t("学员待点名", "Roll calls"),
    t("待考勤", "Instructor checks"),
  ];
  const queues = ["today", "pending", "rollcall", "missing"];
  const agenda = d.agenda.filter((x) =>
    queue === "today"
      ? x.time.startsWith(d.today)
      : queue === "pending"
        ? x.pending
        : queue === "missing"
          ? x.missing
          : x.rollcall,
  );
  const { team, used, present } = totals(d.classes);
  const marks = {
    unmarked: t("未记录", "Unmarked"),
    present: t("出勤", "Present"),
    late: t("迟到", "Late"),
    absent: t("缺勤", "Absent"),
  };
  const person = (id: string | null, name: string | null) =>
    id
      ? (name || t("成员", "Member")) + " #" + id.slice(0, 6)
      : t("未归属", "Unattributed");
  const stats: [string, string | number][] = [
    [t("试听预约学员", "Trial bookings"), d.booked],
    [t("试听到课", "Trial attended"), d.attended],
    [t("转为正式", "Converted"), d.converted],
    [t("试听到课率", "Show rate"), rate(d.attended, d.booked)],
    [t("到课转正率", "Conversion"), rate(d.converted, d.attended)],
    [t("排课场次", "Scheduled lessons"), d.classes.length],
    [t("平台到课人次", "Online visits"), present],
    [t("平台课时包消课", "Credits used"), used],
    [t("导入学员出席", "Imported visits"), d.importedVisits],
    [t("导入学员消课", "Imported usage"), d.importedUsed],
    [t("导入学员续包", "Imported renewals"), d.importedRenewed],
  ];
  return (
    <section
      id="operations"
      className="min-w-0 space-y-5 [overflow-wrap:anywhere]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">
          {t("每日工作台", "Daily workspace")} · {d.today} ET
        </h2>
        <button
          disabled={busy}
          className={control}
          onClick={() => start(() => router.refresh())}
        >
          {t("刷新", "Refresh")}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {tasks.map(([label, count, url, list]) => (
          <Link
            key={label}
            className={tile + " hover:border-current"}
            href={url}
            onClick={() => {
              if (list) setQueue(list);
            }}
            prefetch={false}
          >
            <span className="block text-sm">{label} ↗</span>
            <strong className="text-2xl">{count}</strong>
          </Link>
        ))}
      </div>
      <p className="text-sm">
        {t(
          "全机构待办含逾期任务。教师考勤可按下方月份与校区处理。",
          "Tasks include overdue items across all locations. Select month and campus below for instructor checks.",
        )}
      </p>
      <section className="scroll-mt-24 space-y-2" id="agenda">
        <div className="flex flex-wrap gap-2">
          {queues.map((k, i) => (
            <button
              key={k}
              className={
                control + " aria-pressed:bg-slate-800 aria-pressed:text-white"
              }
              aria-pressed={queue === k}
              onClick={() => setQueue(k)}
            >
              {queueNames[i]}
            </button>
          ))}
          <Link href={contacts + "?queue=renew"} className="py-2 underline">
            {t("查看续费提醒", "Review renewals")}
          </Link>
        </div>
        {!agenda.length && <p>{t("当前清单已清空", "Nothing in this list")}</p>}
        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {agenda.map((a) => (
            <li key={a.id} className={tile}>
              <Link
                href={school + "#lesson-" + a.id}
                prefetch={false}
                className="underline"
              >
                {a.time} ET · {zh ? a.zh || a.en : a.en} · {a.place}
              </Link>
              {a.pending && " · " + t("请假待审", "Leave request")}
              {a.rollcall && " · " + t("待点名", "Roll call due")}
              {a.missing && (
                <Link
                  prefetch={false}
                  className="block underline"
                  href={
                    "/provider?provider=" +
                    org +
                    "&month=" +
                    a.time.slice(0, 7) +
                    "#instructor-" +
                    a.id
                  }
                >
                  {t("教师考勤", "Instructor check")} ↗
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>
      <div className="dashboard-card min-w-0 space-y-4 p-4">
        <h2 className="text-xl font-bold">
          {t("经营驾驶舱", "Operations dashboard")}
        </h2>
        <button
          className={control}
          onClick={() =>
            download("operations-" + d.month, [
              [t("月份", "Month"), d.month],
              [
                t("校区", "Campus"),
                d.campuses.find((c) => c.id === campus)?.name ??
                  t("全部校区", "All campuses"),
              ],
              [t("全机构当月咨询", "All-campus inquiries"), d.inquiries],
              [
                t("全机构平台续包课时", "All-campus renewed credits"),
                d.renewed,
              ],
              ...stats,
              [
                t("员工", "Staff"),
                t("全机构跟进", "Follow-ups"),
                t("转正", "Converted"),
              ],
              ...d.staff.map((a) => [
                person(a.id, a.name),
                a.actions,
                a.converted,
              ]),
              [
                t("教师", "Teacher"),
                t("排课分钟", "Minutes"),
                t("出勤", "Attended"),
                t("缺勤", "Absent"),
              ],
              ...Array.from(team).map(([id, a]) => [
                person(id, a.name),
                a.minutes,
                a.attended,
                a.absent,
              ]),
            ])
          }
        >
          {t("导出经营报表", "Export operations")}
        </button>
        <form
          action="/provider#operations"
          className="flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="provider" value={org} />
          <label className="min-w-0">
            {t("统计月份（多伦多）", "Month (Toronto)")}
            <input
              required
              className={control + " block"}
              type="month"
              name="month"
              defaultValue={d.month}
            />
          </label>
          <label className="min-w-0">
            {t("校区", "Campus")}
            <select
              className={control + " block"}
              name="campus"
              defaultValue={campus}
            >
              <option value="">{t("全部校区", "All campuses")}</option>
              {d.campuses.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className={control}>{t("查看统计", "Apply report")}</button>
          <Link
            className="py-2 underline"
            href={"/provider?provider=" + org + "#operations"}
          >
            {t("回到本月", "Current month")}
          </Link>
        </form>
        <p>
          {t("全机构当月咨询", "All-campus monthly inquiries")} · {d.inquiries}
          　{t("全机构平台续包课时", "All-campus renewed credits")} ·{" "}
          {d.renewed}
        </p>
        <h3 className="font-semibold">
          {t(
            "当月咨询家庭后续进度 · 全机构",
            "Monthly inquiry cohort · All campuses",
          )}
        </h3>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            t("咨询家庭", "Inquired"),
            t("已记录跟进", "Followed up"),
            t("已约试听", "Trial booked"),
            t("已到课", "Attended"),
            t("已转正", "Converted"),
          ].map((label, i) => (
            <li key={label} className="rounded-lg bg-slate-500/10 p-2 text-sm">
              {label}
              <strong className="block text-lg">{d.pipeline[i]}</strong>
              <div className="mt-1 h-1 bg-slate-400/20">
                <div
                  className="h-full bg-teal-600"
                  style={{
                    width: d.pipeline[0]
                      ? (100 * d.pipeline[i]) / d.pipeline[0] + "%"
                      : "0%",
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
        <p className="text-sm">
          {t(
            "每户一次，按咨询、跟进、报名的先后顺序统计，后续进展可跨月。试听和转正需为同一孩子。",
            "Counts unique families progressing in sequence after an inquiry. Later steps may span months. Conversion requires the same child.",
          )}
        </p>
        <h3 className="font-semibold">
          {t("招生漏斗与教学", "Trial funnel & classes")} · {d.month} ·{" "}
          {d.campuses.find((c) => c.id === campus)?.name ??
            t("全部校区", "All campuses")}
        </h3>
        <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {stats.map(([label, value]) => (
            <div className="rounded-lg bg-slate-500/10 p-3" key={label}>
              <dt className="text-sm">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm">
          {t(
            "按试听上课月和校区去重，排除取消和候补。转正含同一孩子后续在本机构的正式报名，可跨月、跨校区。咨询和续包没有校区归属，单列全机构数据。",
            "Unique children by trial month and campus, excluding cancellations and waitlists. Conversion includes subsequent regular bookings across months and locations. Inquiries and renewals are organization-wide.",
          )}
        </p>
        <h3 className="font-semibold">
          {t("员工招生业绩", "Admissions by staff")}
        </h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          {d.staff.map((a) => (
            <li className={tile} key={a.id ?? "none"}>
              {person(a.id, a.name)}
              <p className="text-sm">
                {t("全机构当月跟进", "Monthly follow-ups across campuses")}{" "}
                {a.actions} · {t("本组转正", "Cohort conversions")}{" "}
                {a.converted}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          {t(
            "按首次符合条件的正式报名确认时负责人统计，无快照的历史订单列为未归属。",
            "Conversion credit uses the assigned lead at first qualifying confirmation. Orders without a snapshot are unattributed.",
          )}
        </p>
      </div>
      <section className="space-y-3" id="instructors">
        <h2 className="text-xl font-bold">
          {t("教师课时与出勤", "Instructor hours & attendance")}
        </h2>
        {Array.from(team).map(([id, a]) => (
          <div className={tile} key={id}>
            <strong>{person(id, a.name)}</strong>
            <p>
              {t("排课", "Scheduled")} {a.count} · {a.minutes} min　
              {t("出勤", "Attended")} {a.attended} · {a.credited} min　
              {t("其中迟到", "Late")} {a.late}　{t("缺勤", "Absent")} {a.absent}
              　{t("待记录", "Unmarked")} {a.missing}
            </p>
          </div>
        ))}
        <p className="text-sm">
          {t(
            "出勤分钟按已标记出勤或迟到的计划时长合计，仅机构负责人可登记或更正，不用于工资结算。",
            "Attendance minutes use scheduled durations for present or late marks. Owners can record or correct attendance. Not payroll hours.",
          )}
        </p>
        <label>
          <input
            type="checkbox"
            checked={missing}
            onChange={(e) => onlyMissing(e.target.checked)}
          />{" "}
          {t("仅看已开课且教师未考勤", "Only outstanding instructor checks")}
        </label>
        <p role="status">{message}</p>
        {(!d.classes.length ||
          (missing && ![...team.values()].some((a) => a.missing))) && (
          <p>{t("暂无符合条件的课次", "No matching lessons")}</p>
        )}
        {d.classes
          .filter(
            (c) =>
              !missing || (c.started && c.teacher && c.mark === "unmarked"),
          )
          .map((c) => (
            <article
              id={"instructor-" + c.id}
              data-slot={c.id}
              key={c.id}
              className={tile + " scroll-mt-24 space-y-2"}
            >
              <Link
                className="font-medium underline"
                href={school + "#lesson-" + c.id}
                prefetch={false}
              >
                {c.time} ET · {zh ? c.zh || c.en : c.en} · {c.place} ·{" "}
                {c.minutes} min
              </Link>
              <p>
                {c.teacher
                  ? person(c.teacher, c.name)
                  : t("未分配教师", "No teacher assigned")}{" "}
                · {c.pending && t("请假待审 · ", "Leave pending · ")}
                {c.teacher && marks[c.mark]} ·{" "}
                {t("学员到课", "Students present")} {c.present} ·{" "}
                {t("待点名", "Roll call pending")} {c.missing}
              </p>
              {d.owner && c.teacher && c.started && (
                <form
                  key={c.token}
                  className="flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const value = String(
                      new FormData(e.currentTarget).get("mark"),
                    );
                    start(async () => {
                      setMessage("");
                      const ok = await record(org, c.id, c.token, value).catch(
                        () => false,
                      );
                      setMessage(
                        ok
                          ? t("已保存教师考勤", "Instructor attendance saved")
                          : t(
                              "未保存，请刷新核对教师或权限。",
                              "Not saved. Refresh to check teacher or access.",
                            ),
                      );
                      if (ok) router.refresh();
                    });
                  }}
                >
                  <select
                    className={control}
                    aria-label={t("教师出勤状态", "Instructor status")}
                    defaultValue={c.mark}
                    name="mark"
                  >
                    {Object.entries(marks).map(([k, v]) => (
                      <option value={k} key={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <button disabled={busy} className={control}>
                    {t("保存教师考勤", "Save instructor attendance")}
                  </button>
                </form>
              )}
            </article>
          ))}
      </section>
    </section>
  );
}
