"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { guardian, reserve, history, correct } from "./shared-actions";
const s = z.string(),
  b = z.boolean();
const events = z.array(
  z.object({
    child: s,
    at: s,
    campus: s,
    source: s,
    course: s,
    zh: s.nullable(),
    mark: s,
    slot: s,
    revision: s.optional(),
    canMark: b.optional(),
  }),
);
const members = z.array(
  z.object({
    id: s,
    mine: b,
    child: s.nullable(),
    owner: s.nullable(),
    email: s.nullable(),
    expired: b,
    active: b,
  }),
);
const marks: Record<string, string> = {
  offered: "待家庭预约",
  unmarked: "待点名",
  present: "出席",
  late: "迟到",
  absent: "缺席",
  cancelled: "取消",
  pending_payment: "待付款",
  refunded: "已退款",
  waitlisted: "候补",
};
type T = (a: string, b: string) => string;
const tr = (zh: boolean) => (a: string, b: string) => (zh ? a : b);
function time(at: string) {
  return new Date(at).toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    timeZoneName: "short",
  });
}
export function Guardians({
  kids,
  data,
  zh,
}: {
  kids: { id: string; name: string }[];
  data: unknown;
  zh: boolean;
}) {
  const t = tr(zh),
    router = useRouter(),
    [busy, start] = useTransition(),
    [msg, say] = useState("");
  const rows = members.safeParse(data);
  function run(id: string, action: string, email = "") {
    if (
      action === "remove" &&
      !confirm(
        t("确认取消共享或撤销邀请？", "End sharing or withdraw invitation?"),
      )
    )
      return;
    start(async () => {
      const ok = await guardian(id, action, email);
      say(
        !ok
          ? t("操作失败，请刷新并核对邮箱。", "Refresh and check the email.")
          : action === "invite"
            ? t(
                "请核对下方邀请列表。仅支持已验证的其他账号。",
                "Check invitations below. Only other verified accounts qualify.",
              )
            : t("已更新", "Updated"),
      );
      router.refresh();
    });
  }
  return (
    <fieldset
      disabled={busy}
      id="guardians"
      className="min-w-0 space-y-3 rounded-xl border p-4 [&_button]:rounded [&_button]:border [&_button]:p-2"
    >
      <legend className="font-bold">
        {t("共同监护人", "Shared guardians")}
      </legend>
      <p>
        {t(
          "受邀人可查看该孩子所有机构的学习历史，并使用导入课时预约。不可付款、修改档案或邀请他人。站内邀请 7 天有效。",
          "Shares this child’s learning history across providers and allows booking with imported credits. No billing, editing or delegation. In-app invitation expires in 7 days.",
        )}
      </p>
      {!!kids.length && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget),
              id = String(fd.get("kid")),
              email = String(fd.get("guardian")).trim();
            if (
              confirm(
                kids.find((k) => k.id === id)?.name +
                  " → " +
                  email +
                  " · " +
                  t("确认共享全部学习记录？", "Share all learning records?"),
              )
            )
              run(id, "invite", email);
          }}
        >
          <select
            className="max-w-full border p-2"
            required
            defaultValue=""
            name="kid"
            aria-label={t("共享孩子", "Share child")}
          >
            <option disabled value="">
              {t("选择孩子", "Choose child")}
            </option>
            {kids.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
          <input
            className="min-w-0 rounded border p-2"
            name="guardian"
            type="email"
            required
            placeholder={t("监护人验证邮箱", "Guardian email")}
          />
          <button>{t("邀请监护人", "Invite guardian")}</button>
        </form>
      )}
      {!rows.success
        ? t("无法加载", "Unavailable")
        : rows.data.map((x) => (
            <div
              className="flex flex-wrap items-center gap-2 break-all"
              key={x.id}
            >
              {x.child} ·{" "}
              {x.mine ? x.email : x.owner || t("家庭邀请", "Family invitation")}{" "}
              ·{" "}
              {x.active
                ? t("共享中", "Shared")
                : x.expired
                  ? t("已过期", "Expired")
                  : t("待接受", "Pending")}
              {!x.active && !x.expired && !x.mine && (
                <button type="button" onClick={() => run(x.id, "accept")}>
                  {t("接受邀请", "Accept invite")}
                </button>
              )}
              <button type="button" onClick={() => run(x.id, "remove")}>
                {x.active
                  ? t("停止共享", "End sharing")
                  : t("取消邀请", "Dismiss invite")}
              </button>
            </div>
          ))}
      <p role="status">{msg}</p>
    </fieldset>
  );
}
export function Reserve({
  student,
  slot,
  at,
  zh,
}: {
  student: string;
  slot: string;
  at: string;
  zh: boolean;
}) {
  const t = tr(zh),
    router = useRouter(),
    [busy, start] = useTransition(),
    [msg, say] = useState("");
  return (
    <div>
      {time(at)}{" "}
      <button
        className="rounded border p-2"
        disabled={busy}
        onClick={() => {
          if (
            confirm(
              time(at) +
                " · " +
                t("预约将占用 1 课时，确认？", "Reserve one credit?"),
            )
          )
            start(async () => {
              const result = await reserve(student, slot, at);
              say(
                result === "ok"
                  ? t("已预约", "Booked")
                  : result === "23P01"
                    ? t("与已有课程冲突", "Schedule conflict")
                    : result === "P0020"
                      ? t("余额不足", "Insufficient credits")
                      : t(
                          "请刷新并核对权限与课次",
                          "Refresh and check access and time",
                        ),
              );
              router.refresh();
            });
        }}
      >
        {t("预约上课", "Book lesson")}
      </button>
      <span role="status">{msg}</span>
    </div>
  );
}
export function Timeline({
  student,
  online,
  zh,
}: {
  student?: string;
  online?: unknown;
  zh: boolean;
}) {
  const t: T = tr(zh),
    router = useRouter(),
    [busy, start] = useTransition(),
    [msg, say] = useState(""),
    [data, set] = useState<unknown>(online);
  const rows = events.safeParse(student ? data : online);
  return (
    <details
      className="my-3"
      onToggle={(e) => {
        if (student && e.currentTarget.open)
          start(async () => set(await history(student)));
      }}
    >
      <summary className="cursor-pointer font-semibold text-teal-800">
        {student
          ? t("线上报名与本班考勤纠错", "Online and class history")
          : t("家庭线上报名记录", "Family online records")}
      </summary>
      <p role="status">{busy ? t("处理中…", "Working…") : msg}</p>
      {!rows.success
        ? !busy && t("无法加载记录", "Records unavailable")
        : !rows.data.length
          ? t("暂无记录", "No records")
          : rows.data
              .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
              .map((x, i) => (
                <div
                  className="space-y-2 border-t py-2"
                  key={x.slot + i + (x.revision || "")}
                >
                  <p>
                    {x.source === "online"
                      ? t("线上", "Online")
                      : t("导入", "Imported")}{" "}
                    · {x.child} · {(zh && x.zh) || x.course} · {x.campus} ·{" "}
                    {time(x.at)} · {zh ? marks[x.mark] || x.mark : x.mark}
                  </p>
                  {student && x.canMark && x.revision && (
                    <form
                      className="flex flex-wrap gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget),
                          mark = String(fd.get("mark"));
                        if (
                          confirm(
                            time(x.at) +
                              " · " +
                              x.child +
                              " · " +
                              (zh ? marks[x.mark] : x.mark) +
                              " → " +
                              (zh ? marks[mark] : mark),
                          )
                        )
                          start(async () => {
                            const delta = await correct(
                              student,
                              x.slot,
                              x.revision!,
                              mark,
                              String(fd.get("note")),
                            );
                            say(
                              delta === null
                                ? t(
                                    "记录已变更或余额不足，请复核",
                                    "Check balance and current attendance",
                                  )
                                : t(
                                    "已保存，课时变化 ",
                                    "Saved, credit change ",
                                  ) + delta,
                            );
                            set(await history(student));
                            router.refresh();
                          });
                      }}
                    >
                      <select
                        name="mark"
                        required
                        defaultValue=""
                        aria-label={t("更新点名", "New attendance")}
                      >
                        <option disabled value="">
                          {t("请选择", "Select")}
                        </option>
                        {["present", "late", "absent", "unmarked"]
                          .filter((m) => m !== x.mark)
                          .map((m) => (
                            <option key={m} value={m}>
                              {zh ? marks[m] : m}
                            </option>
                          ))}
                      </select>
                      <input
                        className="min-w-0 border p-2"
                        name="note"
                        required
                        maxLength={300}
                        placeholder={t("点名或更正原因", "Attendance reason")}
                      />
                      <button disabled={busy}>
                        {t("保存考勤", "Save attendance")}
                      </button>
                    </form>
                  )}
                </div>
              ))}
    </details>
  );
}
