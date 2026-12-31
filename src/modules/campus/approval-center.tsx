"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import type { Json } from "@/types/database.types";
import { batchReview, exchange, reviewQueue } from "./inbox-actions";
import { control } from "./control-actions";
const s = z.string(),
  n = z.number().optional(),
  b = z.boolean().nullish();
const schema = z.array(
  z.object({
    id: s,
    student: s,
    label: s,
    code: s,
    title: s,
    zh: s.nullable(),
    site: s,
    state: s,
    at: s.nullable(),
    mine: b,
    can: b,
    yes: n,
    seen: n,
    total: n,
    before: n,
    delta: n,
    reason: s.optional(),
    version: s.optional(),
  }),
);
const states: Record<string, string> = {
  pending: "待审批",
  booked: "已预约",
  accepted: "批准",
  rejected: "拒绝",
  stale: "已过期",
  withdrawn: "已撤回",
  declined: "未获授权",
  expired: "已超时",
  combined: "已合并",
  issue: "账实差异",
  receipts: "停课回执",
};
export function ApprovalCenter({
  org,
  zh,
  owner,
}: {
  org: string;
  zh: boolean;
  owner: boolean;
}) {
  const t = (a: string, b: string) => (zh ? a : b),
    router = useRouter();
  const tabs: Record<string, string> = {
    ...(owner ? { exchange: t("跨班补课与签到", "Visiting makeups") } : {}),
    pending: t("待审批", "Pending reviews"),
    issues: t("课时差异", "Discrepancies"),
    history: t("审批记录", "Review history"),
    checks: t("档案授权", "Identity approvals"),
    receipts: t("停课回执", "Class receipts"),
  };
  const [selected, pick] = useState<string[]>([]);
  const [view, select] = useState("pending"),
    [page, go] = useState(1),
    [pending, start] = useTransition(),
    [rows, set] = useState<z.infer<typeof schema>>([]),
    [msg, say] = useState("");
  async function load(tab: string, num: number) {
    const data = schema.safeParse(await reviewQueue(org, tab, num));
    if (!data.success) {
      say(t("读取失败，请刷新", "Could not load. Refresh."));
      set([]);
      return;
    }
    if (!data.data.length && num > 1) {
      go(num - 1);
      const prev = schema.safeParse(await reviewQueue(org, tab, num - 1));
      set(prev.success ? prev.data : []);
      return;
    }
    set(data.data);
  }
  function show(tab: string, num = 1) {
    pick([]);
    select(tab);
    go(num);
    say("");
    set([]);
    start(() => load(tab, num));
  }
  function run(
    row: z.infer<typeof schema>[number],
    action: string,
    caption: string,
    extra: Record<string, Json> = {},
  ) {
    if (
      !confirm(
        [
          row.site,
          row.code,
          row.label,
          caption,
          row.delta != null
            ? row.before + " → " + (row.before! + row.delta)
            : row.reason,
        ].join(" · "),
      )
    )
      return;
    start(async () => {
      const result = await control(row.student, {
        action,
        id: row.id,
        ...extra,
      });
      say(
        result === "ok"
          ? t("已保存", "Saved")
          : t(
              "请检查权限、授权和最新版本。如档案变化，请撤回后重发。",
              "Check permissions, consents and current records. Withdraw and reissue stale requests.",
            ),
      );
      await load(view, page);
      router.refresh();
    });
  }
  type Row = z.infer<typeof schema>[number];
  function processRows(kind: string, list: Row[]) {
    if (
      !confirm(
        ((
          {
            receipt: t("提醒未确认家长", "Remind families"),
            nudge: t("批量催办", "Remind reviewers"),
            present: t("确认到课扣 1 课时", "Check in and deduct 1"),
            approve: t("批准补课", "Approve exchange"),
            decline: t("拒绝补课", "Decline exchange"),
            accepted: t("批准调整", "Approve adjustment"),
            rejected: t("拒绝调整", "Reject adjustment"),
          } as Record<string, string>
        )[kind] ?? kind) +
          " · " +
          list
            .map(
              (x) =>
                x.label +
                " " +
                x.code +
                (x.delta != null ? " Δ" + x.delta : ""),
            )
            .join("\n"),
      )
    )
      return;
    start(async () => {
      const n =
        kind === "present"
          ? (await exchange("present", list[0].id))
            ? 1
            : null
          : await batchReview(
              kind,
              list.map(({ id, student }) => ({ id, student })),
            );
      say(
        n === null
          ? t(
              "未保存，请核对权限、名额和记录状态",
              "Nothing saved. Check availability and permissions.",
            )
          : n === 0
            ? t(
                "今日已提醒或无可提醒对象",
                "Already reminded today or no recipients",
              )
            : t("已处理 ", "Processed ") + n,
      );
      pick([]);
      await load(view, page);
      router.refresh();
    });
  }
  const chosen = rows.slice(0, 20).filter((x) => selected.includes(x.id));
  const remindable = rows
    .slice(0, 20)
    .filter((x) =>
      view === "receipts" ? x.yes! < x.total! : view === "pending" && x.mine,
    );
  return (
    <details
      id="approvals"
      data-approvals
      onToggle={(e) => {
        if (e.currentTarget.open) show(view);
      }}
      className="rounded-xl border p-4"
    >
      <summary className="cursor-pointer font-bold text-teal-800">
        {t("机构审批中心与通知回执", "Approval center and receipts")}
      </summary>
      <fieldset
        disabled={pending}
        className="mt-3 min-w-0 space-y-3 text-sm [&_button]:rounded-md [&_button]:border [&_button]:p-2"
      >
        <div className="flex flex-wrap gap-2">
          {Object.entries(tabs)
            .filter(([key]) => owner || key !== "checks")
            .map(([key, title]) => (
              <button
                key={key}
                aria-pressed={view === key}
                className="aria-pressed:bg-teal-800 aria-pressed:text-white"
                onClick={() => show(key)}
              >
                {title}
              </button>
            ))}
        </div>
        <p role="status">{pending ? t("处理中…", "Working…") : msg}</p>
        {!pending && !rows.length && !msg && (
          <p>{t("当前没有记录", "No records")}</p>
        )}
        {!!remindable.length && (
          <button
            onClick={() =>
              processRows(view === "receipts" ? "receipt" : "nudge", remindable)
            }
          >
            {view === "receipts"
              ? t("批量提醒本页未确认家长", "Remind unconfirmed on page")
              : t("批量催办本页申请", "Remind reviewers on page")}{" "}
            ({remindable.length})
          </button>
        )}
        {chosen.length > 0 && (
          <div>
            <button
              onClick={() =>
                processRows(view === "pending" ? "accepted" : "approve", chosen)
              }
            >
              {t("批量批准", "Approve selected")} ({chosen.length})
            </button>
            <button
              onClick={() =>
                processRows(view === "pending" ? "rejected" : "decline", chosen)
              }
            >
              {t("批量拒绝", "Decline selected")}
            </button>
          </div>
        )}
        {rows.slice(0, 20).map((x) => (
          <article className="space-y-2 border-t py-2" key={x.student + x.id}>
            {((view === "pending" && x.can) ||
              (view === "exchange" && x.state === "pending")) && (
              <label>
                <input
                  type="checkbox"
                  checked={selected.includes(x.id)}
                  onChange={(ev) =>
                    pick(
                      ev.target.checked
                        ? [...selected, x.id]
                        : selected.filter((id) => id !== x.id),
                    )
                  }
                />
                {t("选择", "Select")} {x.code}
              </label>
            )}
            {view === "exchange" &&
              x.state === "booked" &&
              (x.can ? (
                <button onClick={() => processRows("present", [x])}>
                  {t("补课签到", "Visiting check-in")}
                </button>
              ) : (
                t("未到上课时间", "Not started")
              ))}
            {view === "pending" && x.mine && (
              <button onClick={() => processRows("nudge", [x])}>
                {t("催办", "Remind reviewer")}
              </button>
            )}
            {view === "receipts" && x.yes! < x.total! && (
              <button onClick={() => processRows("receipt", [x])}>
                {t("提醒未确认家长", "Remind unconfirmed")}
              </button>
            )}
            <h3 className="font-bold">
              {x.site} · {(zh && x.zh) || x.title} · {x.label} · {x.code}
            </h3>
            <p>
              {zh ? states[x.state] || x.state : x.state} ·{" "}
              {x.at &&
                new Date(x.at).toLocaleString(zh ? "zh-CN" : "en-CA", {
                  timeZone: "America/Toronto",
                  timeZoneName: "short",
                })}{" "}
              {x.reason}
            </p>
            {x.delta != null && (
              <p>
                {t("余额", "Balance")} {x.before} → {x.before! + x.delta}
              </p>
            )}
            {view === "issues" && (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(x, "request", t("申请纠差", "Reconcile"), {
                    version: x.version!,
                    delta: x.delta!,
                    reason: String(new FormData(e.currentTarget).get("reason")),
                  });
                }}
              >
                <input
                  placeholder={t("核对依据", "Reason")}
                  required
                  name="reason"
                  className="min-w-0 rounded border p-2"
                  maxLength={300}
                />
                <button>{t("提交纠差", "Request reconciliation")}</button>
              </form>
            )}
            {view === "pending" &&
              (x.mine ? (
                <button
                  onClick={() => run(x, "withdrawn", t("撤回", "Withdraw"))}
                >
                  {t("撤回", "Withdraw")}
                </button>
              ) : (
                x.can && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => run(x, "accepted", t("批准", "Approve"))}
                    >
                      {t("批准", "Approve")}
                    </button>
                    <button
                      onClick={() => run(x, "rejected", t("拒绝", "Reject"))}
                    >
                      {t("拒绝", "Reject")}
                    </button>
                  </div>
                )
              ))}
            {x.total != null && (
              <p>
                {x.seen != null && (
                  <>
                    {t("已读", "Read")} {x.seen}/{x.total} ·{" "}
                  </>
                )}
                {t("已确认", "Confirmed")} {x.yes}/{x.total}
              </p>
            )}
            {view === "checks" && ["pending", "expired"].includes(x.state) && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    run(x, "withdraw", t("撤回核验", "Withdraw check"))
                  }
                >
                  {t("撤回核验", "Withdraw check")}
                </button>
                {x.state === "pending" && !!x.total && x.yes === x.total && (
                  <button
                    onClick={() =>
                      run(x, "finish", t("确认档案合并", "Complete merge"))
                    }
                  >
                    {t("确认档案合并", "Complete merge")}
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
        <div className="flex gap-2">
          <button disabled={page === 1} onClick={() => show(view, page - 1)}>
            {t("上一页", "Previous")}
          </button>
          <button
            disabled={rows.length <= 20}
            onClick={() => show(view, page + 1)}
          >
            {t("下一页", "Next")}
          </button>
        </div>
      </fieldset>
    </details>
  );
}
