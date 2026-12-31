"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { exchange } from "./inbox-actions";
import { statement, updateBooking } from "./booking-actions";
import type { Json } from "@/types/database.types";
const s = z.string(),
  n = z.number(),
  b = z.boolean(),
  base = { slot: s, at: s, label: s };
const report = z.object({
  revision: s,
  balance: n,
  total: n,
  held: n,
  pack: z.object({ units: n, used: n, held: n }).nullable(),
  entries: z.array(
    z.object({
      ...base,
      can: b,
      version: s,
      choices: z.array(z.object({ ...base, minutes: n })).optional(),
      application: z.object({ id: s, state: s, at: s, label: s }).nullish(),
      makeups: z.array(z.object({ slot: s, at: s, weekday: b })).optional(),
      duplicate: z.object({ id: s, can: b }).nullable(),
    }),
  ),
  options: z.array(
    z.object({ ...base, key: s, free: n, position: n, deadline: s.nullable() }),
  ),
  ledger: z.array(
    z.object({ at: s, label: s, source: s, action: s, delta: n }),
  ),
});
const labels: Record<string, string> = {
  book: "预约上课",
  adjust: "课时调整",
  reconcile: "差异复核",
  expired: "候补超时",
  grace: "等待确认",
  group: "档案合并",
  ungroup: "撤销合并",
  wait: "加入候补",
  leave: "退出候补",
  reserve: "预约",
  cancel: "取消预约",
  swap: "换课",
  merge: "合并重复预约",
  promoted: "候补转正",
  skipped: "未能递补",
  transfer: "转班",
  join: "加报",
  import: "导入",
  renew: "续包",
  assign: "分班",
  unmarked: "撤销点名",
  present: "出席",
  absent: "缺席",
  late: "迟到",
  confirmed: "已确认",
  cancelled: "已取消",
  waitlisted: "候补",
  refunded: "已退款",
  pending_payment: "待付款",
};
export function BookingPanel({
  student,
  zh,
  targets,
}: {
  student: string;
  zh: boolean;
  targets?: { id: string; title: string }[];
}) {
  const t = (cn: string, en: string) => (zh ? cn : en),
    owner = !!targets,
    router = useRouter();
  const [pending, start] = useTransition(),
    [data, set] = useState<z.infer<typeof report> | null>(null),
    [msg, say] = useState(""),
    [dest, choose] = useState("");
  const date = (v: string) =>
    new Date(v).toLocaleString(zh ? "zh-CN" : "en-CA", {
      timeZone: "America/Toronto",
      timeZoneName: "short",
    });
  const title = (x: { label: string; at: string }) =>
    x.label + " · " + date(x.at);
  async function load() {
    const parsed = report.safeParse(await statement(student, owner));
    set(parsed.success ? parsed.data : null);
    if (!parsed.success) say(t("读取失败，请刷新", "Unable to load. Refresh."));
  }
  function request(
    kind: string,
    id: string,
    caption: string,
    payload: Record<string, string> = {},
  ) {
    if (!confirm(caption)) return;
    start(async () => {
      const ok = await exchange(kind, id, payload);
      say(
        ok
          ? t("已保存", "Saved")
          : t(
              "名额、审批或课次已变化，请重新核对。",
              "Availability or approval changed. Review again.",
            ),
      );
      await load();
      router.refresh();
    });
  }
  function save(payload: Json, text: string) {
    if (!confirm(text)) return;
    start(async () => {
      const code = await updateBooking(student, payload);
      const errors: Record<string, string> = {
        P0033: t("确认已超时，请刷新", "Offer expired. Refresh."),
        P0031: t(
          "目标已满，原预约不变",
          "Full. Your original booking is unchanged.",
        ),
        P0025: t(
          "不允许取消或已过截止时间",
          "Cancellation unavailable or past cutoff",
        ),
        P0020: t("课时不足", "Insufficient credits"),
        P0021: t("请选择同课程班级", "Select the same program"),
        P0022: t("请先完成已开始课次的点名", "Mark started lessons first"),
        "23P01": t(
          "课程时间冲突，原预约不变",
          "Conflict. Original booking unchanged.",
        ),
      };
      say(
        code === "ok"
          ? t("已更新", "Updated")
          : errors[code] ||
              t(
                "未保存，请核对最新记录和权限。",
                "Not saved. Review updated records and access.",
              ),
      );
      await load();
      router.refresh();
    });
  }
  const open = data?.options.filter((x) => x.free > 0 && !x.position) ?? [];
  return (
    <details
      className="my-3 min-w-0 rounded-lg border p-3 text-sm"
      data-booking
      onToggle={(e) => {
        if (e.currentTarget.open) start(load);
        else {
          set(null);
          say("");
        }
      }}
    >
      <summary className="cursor-pointer font-bold text-teal-800">
        {owner
          ? t("转班换课、重复预约与对账", "Transfer options and reconciliation")
          : t("预约、改期、候补与课时流水", "Bookings and credit ledger")}
      </summary>
      <p role="status">{pending ? t("处理中…", "Working…") : msg}</p>
      {data && (
        <fieldset
          disabled={pending}
          key={data.revision}
          className="min-w-0 space-y-3 py-2 [&_button]:rounded [&_button]:border [&_button]:p-2 [&_select]:max-w-full [&_select]:border [&_select]:p-2"
        >
          <p>
            {t("导入余额", "Imported balance")} {data.balance} ·{" "}
            {t("已约", "Reserved")} {data.held} · {t("可约", "Available")}{" "}
            {data.balance - data.held}
          </p>
          <p
            className={
              data.balance === data.total
                ? "text-teal-800"
                : "font-bold text-red-700"
            }
          >
            {data.balance === data.total
              ? t("流水与余额一致", "Ledger matches balance")
              : t("对账差额", "Discrepancy") +
                " " +
                (data.balance - data.total)}
          </p>
          {data.pack && (
            <p>
              {t("同课程线上课时包（独立）", "Online pack (separate)")} ·{" "}
              {t("总计", "Total")} {data.pack.units} · {t("已用", "Used")}{" "}
              {data.pack.used} · {t("已约", "Booked")} {data.pack.held} ·{" "}
              {t("剩余", "Remaining")} {data.pack.units - data.pack.used}
            </p>
          )}
          {!owner && (
            <p>
              {t(
                "候补不占课时。按顺序递补，设有确认期限时须按时确认。",
                "Waitlisting holds no credits. Seats go in order. Confirm by the deadline when shown.",
              )}
            </p>
          )}
          {!owner &&
            data.options.map((x) => {
              const action = x.position ? "leave" : x.free ? "book" : "wait";
              const label = zh
                ? labels[action]
                : action === "leave"
                  ? "Leave waitlist"
                  : action === "book"
                    ? "Book lesson"
                    : "Join waitlist";
              return (
                <div
                  key={x.slot}
                  data-option={x.slot}
                  className="border-t py-2"
                >
                  <p>{title(x)}</p>
                  {x.deadline && (
                    <div>
                      <p>
                        {t("确认期限", "Confirm by")} {date(x.deadline)}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          save(
                            { action: "confirm", slot: x.slot, at: x.at },
                            t("确认候补", "Confirm seat") + " · " + title(x),
                          )
                        }
                      >
                        {t("确认候补", "Confirm seat")}
                      </button>
                    </div>
                  )}
                  {x.position
                    ? t("候补顺位 ", "Waitlist position ") + x.position
                    : t("剩余名额 ", "Seats left ") + x.free}{" "}
                  <button
                    type="button"
                    onClick={() =>
                      save(
                        { action, slot: x.slot, at: x.at },
                        label + " · " + title(x),
                      )
                    }
                  >
                    {label}
                  </button>
                </div>
              );
            })}
          {data.entries.map((e) => (
            <div
              data-booked={e.slot}
              key={e.slot}
              className="space-y-2 border-t pt-2"
            >
              <p>
                {t("已预约", "Booked")} · {title(e)}
              </p>
              {!owner && e.application && (
                <div className="space-y-2 rounded-lg bg-teal-50 p-3">
                  <p>
                    {e.application.state === "approved"
                      ? t(
                          "已批准，确认后才占位",
                          "Approved. Confirm to secure seat.",
                        )
                      : t(
                          "等待审批，原预约保留",
                          "Pending approval. Original seat kept.",
                        )}{" "}
                    · {title(e.application)} · 1:1
                  </p>
                  {e.application.state === "approved" && (
                    <button
                      className="border p-2"
                      onClick={() =>
                        request(
                          "book",
                          e.application!.id,
                          t(
                            "确认换课并释放原位？",
                            "Confirm exchange and release original seat?",
                          ),
                        )
                      }
                    >
                      {t("确认跨班预约", "Confirm visiting seat")}
                    </button>
                  )}
                  <button
                    className="border p-2"
                    onClick={() =>
                      request(
                        "withdraw",
                        e.application!.id,
                        t(
                          "撤回后保留原课次，可以重新申请。确认撤回？",
                          "Withdraw and keep your original seat? You can reapply.",
                        ),
                      )
                    }
                  >
                    {t("撤回补课申请", "Withdraw exchange")}
                  </button>
                </div>
              )}
              {!owner && !e.application && !!e.choices?.length && (
                <section className="space-y-2 rounded-lg border p-3">
                  <h4>
                    {t(
                      "跨班或跨校区补课 · 同课程等时长 1:1，审批后需确认",
                      "Visiting classes · Same program and duration, 1:1. Confirm after approval.",
                    )}
                  </h4>
                  {e.choices.map((x) => (
                    <button
                      className="block rounded border p-2 text-left"
                      key={x.slot}
                      onClick={() =>
                        request("apply", student, title(x) + " · 1:1?", {
                          slot: e.slot,
                          version: e.version,
                          target: x.slot,
                          time: x.at,
                        })
                      }
                    >
                      {t("申请补课", "Request exchange")} · {title(x)} ·{" "}
                      {x.minutes} min
                    </button>
                  ))}
                </section>
              )}
              {!owner && !e.application && e.makeups && (
                <div
                  data-makeup
                  className="space-y-2 rounded-lg bg-teal-50 p-3"
                >
                  <strong>
                    {t(
                      "补课安排 · 可保留原时间",
                      "Makeup · Keep this time or choose another",
                    )}
                  </strong>
                  <p>
                    {e.makeups.length
                      ? t(
                          "已排除冲突及满员，优先同星期、相近时段。确认改选前保留当前席位。",
                          "Available times, ranked by weekday and time. Current seat held until you switch.",
                        )
                      : t(
                          "暂无可换时段，已保留当前补课。",
                          "No alternatives. Your current makeup is reserved.",
                        )}
                  </p>
                  {e.makeups.map((x, i) => (
                    <button
                      type="button"
                      key={x.slot}
                      data-suggestion={x.slot}
                      onClick={() =>
                        save(
                          {
                            action: "makeup",
                            slot: e.slot,
                            at: e.at,
                            version: e.version,
                            target: x.slot,
                            time: x.at,
                          },
                          title(e) + " → " + date(x.at),
                        )
                      }
                    >
                      {i === 0 ? t("推荐 ", "Recommended ") : ""}
                      {date(x.at)}{" "}
                      {x.weekday ? t("同星期", "Same weekday") : ""}
                    </button>
                  ))}
                </div>
              )}
              {e.duplicate && (
                <p className="text-amber-800">
                  {t(
                    "检测到同一学员、班级、校区和时间的线上报名。请机构核对。",
                    "Matching online booking. Provider review required.",
                  )}
                  {owner && e.can && e.duplicate.can && (
                    <button
                      type="button"
                      onClick={() =>
                        save(
                          {
                            action: "merge",
                            slot: e.slot,
                            at: e.at,
                            version: e.version,
                            online: e.duplicate!.id,
                          },
                          title(e) +
                            " · " +
                            t(
                              "保留免费线上报名，撤销重复导入预约并释放占用？",
                              "Keep the free online booking and release the duplicate imported hold?",
                            ),
                        )
                      }
                    >
                      {t("合并并保留线上报名", "Merge into online")}
                    </button>
                  )}
                </p>
              )}
              {!owner &&
                !e.makeups &&
                (e.can ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        save(
                          {
                            action: "cancel",
                            slot: e.slot,
                            at: e.at,
                            version: e.version,
                          },
                          t("取消预约？", "Cancel booking?") + " " + title(e),
                        )
                      }
                    >
                      {t("取消预约", "Cancel booking")}
                    </button>
                    {!!open.length && (
                      <form
                        className="flex flex-wrap gap-2"
                        onSubmit={(ev) => {
                          ev.preventDefault();
                          const x = open.find(
                            (o) =>
                              o.slot ===
                              new FormData(ev.currentTarget).get("newSlot"),
                          );
                          if (x)
                            save(
                              {
                                action: "reschedule",
                                slot: e.slot,
                                at: e.at,
                                version: e.version,
                                target: x.slot,
                                time: x.at,
                              },
                              title(e) + " → " + title(x),
                            );
                        }}
                      >
                        <select
                          required
                          name="newSlot"
                          defaultValue=""
                          aria-label={t("改期目标", "New time")}
                        >
                          <option disabled value="">
                            {t("选择新课次", "Choose another time")}
                          </option>
                          {open.map((x) => (
                            <option key={x.slot} value={x.slot}>
                              {title(x)}
                            </option>
                          ))}
                        </select>
                        <button>{t("确认改期", "Reschedule")}</button>
                      </form>
                    )}
                  </>
                ) : (
                  <p>
                    {t(
                      "固定排课或已超过取消期限，请联系机构。",
                      "Fixed lesson or past cutoff. Contact the provider.",
                    )}
                  </p>
                ))}
            </div>
          ))}
          {targets && targets.length > 0 && data.entries.length > 0 && (
            <form
              className="grid min-w-0 gap-2 border-t pt-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                const fd = new FormData(ev.currentTarget),
                  [destination, group] = dest.split("/");
                const plan: Json[] = [],
                  summary = [targets.find((x) => x.id === dest)?.title];
                for (const e of data.entries) {
                  const mode = fd.get(e.slot);
                  if (!mode || mode === "keep") continue;
                  const x = open.find((o) => o.key === dest && o.slot === mode);
                  plan.push({
                    slot: e.slot,
                    at: e.at,
                    version: e.version,
                    mode: x ? "swap" : "cancel",
                    target: x?.slot ?? null,
                    time: x?.at ?? null,
                  });
                  summary.push(
                    title(e) + " → " + (x ? title(x) : t("取消", "Cancel")),
                  );
                }
                save(
                  {
                    action: "move",
                    destination,
                    group,
                    revision: data.revision,
                    plan,
                  },
                  summary.join("\n"),
                );
              }}
            >
              <strong>
                {t(
                  "同课程逐节转班（退出原班候补）",
                  "Transfer within program (leaves old waitlists)",
                )}
              </strong>
              <select
                required
                name="moveTo"
                aria-label={t("转入班级", "New class")}
                value={dest}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">{t("请选择班级", "Select class")}</option>
                {targets.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </select>
              {data.entries.map((e) => (
                <label key={dest + e.slot}>
                  {title(e)}
                  <select
                    className="block w-full"
                    name={e.slot}
                    disabled={!e.can}
                    defaultValue="keep"
                  >
                    <option value="keep">
                      {t("保留原课次", "Keep original")}
                    </option>
                    <option value="cancel">
                      {t("取消并释放", "Cancel and release")}
                    </option>
                    {open
                      .filter((x) => x.key === dest)
                      .map((x) => (
                        <option key={x.slot} value={x.slot}>
                          {title(x)}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
              <button>{t("确认转班方案", "Apply transfer plan")}</button>
            </form>
          )}
          <details>
            <summary>
              {t("课时流水和线上记录", "Ledger and online activity")}
            </summary>
            {data.ledger.map((x, i) => (
              <p key={i} className="border-t py-1">
                {date(x.at)} ·{" "}
                {x.source === "online"
                  ? t("线上", "Online")
                  : t("导入", "Imported")}{" "}
                · {x.label} · {zh ? labels[x.action] || x.action : x.action}{" "}
                {x.delta > 0 ? "+" : ""}
                {x.delta}
              </p>
            ))}
          </details>
        </fieldset>
      )}
    </details>
  );
}
