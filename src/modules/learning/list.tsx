"use client";
import { describeRules } from "./rules";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { changeStudent } from "./action";
import type { StudentRecord } from "./board";
const names: Record<string, string[]> = {
  confirmed: ["已确认", "Confirmed"],
  waitlisted: ["候补", "Waitlisted"],
  cancelled: ["已取消", "Cancelled"],
  pending: ["请假待审批", "Leave pending"],
  approved: ["已准假", "Leave approved"],
  declined: ["请假未通过", "Leave declined"],
  transferred: ["已转班", "Transferred"],
  made_up: ["已预约补课", "Makeup booked"],
  present: ["出席", "Present"],
  late: ["迟到", "Late"],
  absent: ["缺席", "Absent"],
  unmarked: ["未点名", "Not marked"],
};
export function StudentList({
  rows,
  mode,
  zh,
}: {
  rows: StudentRecord[];
  mode: string;
  zh: boolean;
}) {
  const family = mode === "family",
    office = mode === "office";
  const [filter, setFilter] = useState("");
  const [pending, run] = useTransition();
  const [notice, setNotice] = useState("");
  const router = useRouter();
  const t = (cn: string, en: string) => (zh ? cn : en);
  const name = (s: string) => names[s]?.[zh ? 0 : 1] ?? s;
  const students = new Map(rows.map((r) => [r.tag, r.child]));
  function save(r: StudentRecord, action: string, value = "") {
    setNotice("");
    run(async () => {
      let ok = false;
      try {
        ok = await changeStudent({ id: r.id, token: r.token, action, value });
      } catch {
        ok = false;
      }
      setNotice(
        ok
          ? t("已保存", "Saved")
          : t(
              "操作未确认，请刷新后核对名额、时间和最新状态。",
              "Could not confirm. Refresh and check availability, time and status.",
            ),
      );
      router.refresh();
    });
  }
  return (
    <section id="students" className="scroll-mt-24 space-y-3">
      <h2 className="text-xl font-semibold">
        {family
          ? t("学习记录与请假", "Learning records & leave")
          : office
            ? t("学员请假审批", "Student leave requests")
            : t("课后反馈", "Lesson feedback")}
      </h2>
      {family && students.size > 1 && (
        <select
          className="max-w-full rounded-lg border p-2"
          aria-label={t("按孩子筛选", "Filter by child")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">{t("所有孩子", "All children")}</option>
          {Array.from(students, ([id, n]) => (
            <option key={id} value={id}>
              {n} · {id}
            </option>
          ))}
        </select>
      )}
      <p role="status" className="text-accent">
        {pending ? t("保存中…", "Saving…") : notice}
      </p>
      {!rows.length && (
        <p className="text-muted text-sm">
          {family
            ? t(
                "报名时选择孩子，课表、签到和教师评语将在这里显示。",
                "Select a child at enrollment to see lessons, attendance and feedback here.",
              )
            : office
              ? t("暂无待审申请", "No pending student requests.")
              : t(
                  "已签到的学员将在这里显示。",
                  "Checked-in students appear here.",
                )}
        </p>
      )}
      {rows
        .filter((r) => !filter || filter === r.tag)
        .map((r) => {
          const makeup = r.state === "approved";
          return (
            <article
              data-student={r.child}
              key={r.id + r.token}
              className="dashboard-card space-y-2 p-4 break-words"
            >
              <h3 className="font-semibold">
                {r.child} · {(zh && r.zh) || r.course} ·{" "}
                {(zh && r.sessionZh) || r.session}
              </h3>
              <p className="text-sm">
                {r.time} · {r.campus} · #{r.id.slice(0, 8)}
              </p>
              <p className="text-accent font-medium">
                {r.origin === "made_up"
                  ? t("补课 · ", "Makeup · ")
                  : r.origin === "transferred"
                    ? r.trial
                      ? t("试听改期 · ", "Rescheduled trial · ")
                      : t("转入 · ", "Transfer · ")
                    : ""}
                {name(r.status)}{" "}
                {r.state !== "none" &&
                  (r.state === "transferred" && r.trial
                    ? t("已改期", "Rescheduled")
                    : name(r.state))}{" "}
                {r.status === "confirmed" && name(r.mark)}
              </p>
              {r.rules && mode !== "teacher" && (
                <p className="text-muted text-sm">
                  {describeRules(r.rules, zh)}
                </p>
              )}
              {makeup && r.canMakeup === false && (
                <p>
                  {t(
                    "本次请假无可用补课资格或已过期。",
                    "No makeup entitlement or the window has expired.",
                  )}
                </p>
              )}
              {r.feedback && (
                <p className="border-l-2 pl-3 whitespace-pre-wrap">
                  {r.feedback}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {family &&
                  r.state === "pending" &&
                  r.status === "confirmed" && (
                    <Button
                      disabled={pending}
                      onClick={() => save(r, "withdraw")}
                    >
                      {t("撤销请假", "Withdraw request")}
                    </Button>
                  )}
                {office && (
                  <>
                    {r.open && (
                      <Button
                        disabled={pending}
                        onClick={() => {
                          if (
                            confirm(
                              r.canMakeup === false
                                ? t(
                                    "批准并释放名额，本次不含补课。",
                                    "Release this place without makeup?",
                                  )
                                : t(
                                    "批准后释放原名额，家长可另选补课。",
                                    "Release this seat and allow a makeup booking?",
                                  ),
                            )
                          )
                            save(r, "approve");
                        }}
                      >
                        {t("批准请假", "Approve leave")}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      disabled={pending}
                      onClick={() => save(r, "decline")}
                    >
                      {t("驳回请假", "Decline request")}
                    </Button>
                  </>
                )}
                {family &&
                  r.canLeave !== false &&
                  r.open &&
                  !r.feedback &&
                  r.state !== "pending" && (
                    <Button
                      disabled={pending}
                      variant="outline"
                      onClick={() => save(r, "request")}
                    >
                      {t("申请请假", "Request student leave")}
                    </Button>
                  )}
              </div>
              {family &&
                ((makeup && r.canMakeup !== false) ||
                  (r.canMove !== false &&
                    r.open &&
                    !r.feedback &&
                    r.state !== "pending")) && (
                  <details>
                    <summary className="cursor-pointer font-medium">
                      {makeup
                        ? t("选择补课", "Choose makeup")
                        : r.trial
                          ? t("试听改期", "Reschedule trial")
                          : t("转班或换课次", "Transfer lesson")}
                    </summary>
                    <p className="my-2 text-sm">
                      {t(
                        "仅显示同课程有余位且时间不冲突的免费课次。",
                        "Only available free lessons in the same program without a schedule conflict are shown.",
                      )}
                    </p>
                    {r.options.length ? (
                      <form
                        className="space-y-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const value = String(
                            new FormData(e.currentTarget).get("slot"),
                          );
                          if (
                            makeup ||
                            confirm(
                              r.trial
                                ? t(
                                    "确认试听改期？新预约成功后才会释放原名额。",
                                    "Reschedule this trial? The original seat is released only after the new booking succeeds.",
                                  )
                                : t(
                                    "确认转班？成功后原名额将释放。",
                                    "Transfer and release the original seat?",
                                  ),
                            )
                          )
                            save(r, makeup ? "makeup" : "transfer", value);
                        }}
                      >
                        {r.options.map((x) => (
                          <label
                            key={x.id}
                            className="block rounded border p-2"
                          >
                            <input
                              type="radio"
                              required
                              name="slot"
                              value={x.id + "|" + x.version}
                            />{" "}
                            {(zh && x.zh) || x.title} · {x.time} · {x.place}
                          </label>
                        ))}
                        <Button disabled={pending} type="submit">
                          {makeup
                            ? t("确认补课", "Confirm makeup")
                            : r.trial
                              ? t("确认改期", "Confirm reschedule")
                              : t("确认转班", "Confirm transfer")}
                        </Button>
                      </form>
                    ) : (
                      <p>
                        {t(
                          "暂无合适课次，请联系机构。",
                          "No suitable dates. Contact the provider.",
                        )}
                      </p>
                    )}
                  </details>
                )}
              {mode === "teacher" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(
                      r,
                      "feedback",
                      String(
                        new FormData(e.currentTarget).get("feedback"),
                      ).trim(),
                    );
                  }}
                >
                  <label>
                    {t(
                      "课堂表现和练习建议（家长可见）",
                      "Progress and practice suggestions shared with the family",
                    )}
                    <textarea
                      className="my-2 block w-full rounded-lg border p-3"
                      required
                      maxLength={1500}
                      name="feedback"
                      defaultValue={r.feedback ?? ""}
                    />
                  </label>
                  <Button disabled={pending} type="submit">
                    {t("发布反馈", "Publish feedback")}
                  </Button>
                </form>
              )}
            </article>
          );
        })}
    </section>
  );
}
