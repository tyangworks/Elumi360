"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import type { Json } from "@/types/database.types";
import {
  reviewData,
  control,
  closureChoices,
  replaceLessons,
} from "./control-actions";
const s = z.string(),
  n = z.number(),
  b = z.boolean();
const report = z.object({
  version: s,
  balance: n,
  ledger: n,
  requests: z.array(
    z.object({
      id: s,
      delta: n,
      reason: s,
      before: n,
      at: s,
      mine: b.nullable(),
      mayApprove: b.nullable(),
      state: s,
    }),
  ),
  matches: z.array(
    z.object({
      person: s,
      code: s,
      label: s,
      classes: n,
      credits: n,
      linked: b,
      version: s,
    }),
  ),
  links: z.array(z.object({ id: s, code: s, count: n })),
});
const slots = z.array(z.object({ id: s, version: s, at: s, count: n }));
const translate = (zh: boolean) => (cn: string, en: string) => (zh ? cn : en);
const states: Record<string, string> = {
  pending: "待审批",
  accepted: "已批准",
  rejected: "已拒绝",
  withdrawn: "已撤回",
  stale: "已失效",
};
function date(value: string) {
  return new Date(value).toLocaleString("en-CA", {
    timeZone: "America/Toronto",
    timeZoneName: "short",
  });
}
const panel =
  "grid min-w-0 gap-2 rounded-lg bg-slate-50 p-3 text-sm [&_input]:max-w-full [&_input]:rounded [&_input]:border [&_input]:p-2 [&_button]:rounded [&_button]:border [&_button]:p-2";
export function Controls({
  student,
  code,
  zh,
  owner,
}: {
  student: string;
  code: string;
  zh: boolean;
  owner: boolean;
}) {
  const t = translate(zh),
    router = useRouter(),
    [pending, start] = useTransition(),
    [data, set] = useState<z.infer<typeof report> | null>(null),
    [msg, say] = useState("");
  async function load() {
    const parsed = report.safeParse(await reviewData(student));
    set(parsed.success ? parsed.data : null);
    if (!parsed.success) say(t("暂时无法读取", "Review unavailable"));
  }
  function run(input: Json, confirmation: string) {
    if (!confirm(code + " · " + confirmation)) return;
    start(async () => {
      const result = await control(student, input);
      const messages: Record<string, string> = {
        ok: t("已保存", "Saved"),
        "23505": t(
          "存在待审申请或重复班级",
          "Pending request or duplicate class",
        ),
        "42501": t(
          "须由另一位有权限的负责人复核",
          "A different authorized reviewer is required",
        ),
        "23P01": t("学员课程冲突", "Schedule conflict"),
        P0034: t("须先完成家庭授权", "Guardian approvals required"),
        P0032: t(
          "请先处理候补或审批",
          "Resolve waitlists or pending reviews first",
        ),
        P0020: t(
          "请核对变动值及已占用课时",
          "Check amount and reserved credits",
        ),
      };
      say(
        messages[result] ||
          t(
            "记录已变化或权限不足，请重新核对",
            "Refresh and verify records and access",
          ),
      );
      await load();
      router.refresh();
    });
  }
  const gap = data ? data.ledger - data.balance : 0;
  return (
    <details
      data-controls
      className="my-3"
      onToggle={(e) => {
        if (e.currentTarget.open) start(load);
        else {
          say("");
          set(null);
        }
      }}
    >
      <summary className="cursor-pointer font-semibold text-teal-800">
        {owner
          ? t("课时复核与重复档案", "Credit review and duplicate records")
          : t("课时复核", "Credit review")}
      </summary>
      <p role="status">{pending ? t("处理中…", "Working…") : msg}</p>
      {data && (
        <fieldset disabled={pending} className={panel}>
          <p>
            {t("现有余额", "Balance")} {data.balance} ·{" "}
            {t("流水净额", "Ledger")} {data.ledger} ·{" "}
            {t("待纠差额", "Correction")} {gap}
          </p>
          <p>
            {t(
              "机构所有者和本校负责人须分别申请与审批。差异须先按流水净额纠正。",
              "The owner and campus manager must review each other’s requests. Reconcile differences first.",
            )}
          </p>
          {!data.requests.some((x) => x.state === "pending") && (
            <form
              key={data.version}
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget),
                  delta = Number(fd.get("delta")),
                  reason = String(fd.get("reason")).trim();
                if (!delta || !reason) {
                  say(
                    t(
                      "请输入非零课时与原因",
                      "Enter non-zero credits and a reason",
                    ),
                  );
                  return;
                }
                run(
                  { action: "request", version: data.version, delta, reason },
                  data.balance +
                    " → " +
                    (data.balance + delta) +
                    " · " +
                    reason,
                );
              }}
            >
              <label>
                {t("增减课时（负数扣减）", "Credit change (+/−)")}
                <input
                  name="delta"
                  type="number"
                  readOnly={!!gap}
                  defaultValue={gap || ""}
                  required
                />
              </label>
              <input
                required
                maxLength={300}
                name="reason"
                placeholder={t("复核原因", "Reason")}
              />
              <button>{t("提交复核", "Request review")}</button>
            </form>
          )}
          {data.requests.map((x) => (
            <div className="space-y-2 border-t pt-2" key={x.id}>
              <p>
                {date(x.at)} · {x.before} → {x.before + x.delta} ·{" "}
                {zh ? states[x.state] : x.state} · {x.reason}
              </p>
              {x.state === "pending" &&
                (x.mine ? (
                  <button
                    onClick={() =>
                      run(
                        { id: x.id, action: "withdrawn" },
                        t("撤回申请", "Withdraw request"),
                      )
                    }
                    type="button"
                  >
                    {t("撤回", "Withdraw")}
                  </button>
                ) : (
                  x.mayApprove && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          run(
                            { id: x.id, action: "accepted" },
                            t("批准", "Approve") +
                              " " +
                              x.before +
                              " → " +
                              (x.before + x.delta),
                          )
                        }
                      >
                        {t("批准", "Approve")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          run(
                            { id: x.id, action: "rejected" },
                            t("拒绝", "Reject"),
                          )
                        }
                      >
                        {t("拒绝", "Reject")}
                      </button>
                    </>
                  )
                ))}
            </div>
          ))}
          {owner && (
            <>
              <details data-verify>
                <summary>
                  {t(
                    "非同名或多监护人档案核验",
                    "Verify alternate name or shared profile",
                  )}
                </summary>
                <form
                  className="grid gap-2 py-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    run(
                      {
                        action: "start",
                        code: String(fd.get("secondary")),
                        name: String(fd.get("originalName")),
                        reason: String(fd.get("note")),
                      },
                      t(
                        "向所有监护人请求授权",
                        "Ask all guardians to authorize",
                      ) +
                        " · " +
                        fd.get("secondary"),
                    );
                  }}
                >
                  <p>
                    {t(
                      "主档须已认领。核验副档资料后发起，全部监护人同意后在审批中心完成。",
                      "Use a claimed primary profile. Verify the secondary details and complete in Approval center after all guardians consent.",
                    )}
                  </p>
                  <input
                    required
                    name="secondary"
                    maxLength={48}
                    placeholder={t("副档学号", "Secondary ID")}
                  />
                  <input
                    required
                    name="originalName"
                    maxLength={100}
                    placeholder={t("副档原姓名", "Original student name")}
                  />
                  <input
                    name="note"
                    required
                    maxLength={300}
                    placeholder={t(
                      "核验依据（勿填证件号）",
                      "Verification note, no ID numbers",
                    )}
                  />
                  <button>{t("发起档案核验", "Request identity check")}</button>
                </form>
              </details>
              <strong>
                {t(
                  "同名档案 · 请线下核验身份",
                  "Same-name records · Verify identity first",
                )}
              </strong>
              {!data.matches.length && !data.links.length && (
                <p>{t("无同名记录", "No matching names")}</p>
              )}
              {data.matches.map((x) => (
                <form
                  key={x.person}
                  className="space-y-2 border-t pt-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(
                      {
                        action: "combine",
                        version: data.version,
                        person: x.person,
                        sourceVersion: x.version,
                        reason: String(
                          new FormData(e.currentTarget).get("evidence"),
                        ),
                      },
                      x.code +
                        " → " +
                        code +
                        " · " +
                        t(
                          "该家庭将看到副档全部上课记录，撤销不能收回已查看的信息。确认已核验？",
                          "This family will see the secondary history. Undo cannot retract viewed information. Identity verified?",
                        ),
                    );
                  }}
                >
                  <p>
                    {x.label} · {x.code} · {t("班级数", "Classes")} {x.classes}{" "}
                    · {t("课时", "Credits")} {x.credits}
                  </p>
                  {x.linked ? (
                    t(
                      "已关联或邀请中，不可并入",
                      "Linked or invited. Cannot merge.",
                    )
                  ) : (
                    <>
                      <input
                        name="evidence"
                        placeholder={t(
                          "核验说明（勿填证件号）",
                          "Verification note, no ID numbers",
                        )}
                        maxLength={300}
                        required
                      />
                      <button>
                        {t("合并至本档案", "Merge into this profile")}
                      </button>
                    </>
                  )}
                </form>
              ))}
              {data.links.map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() =>
                    run(
                      { action: "undo", version: data.version, id: x.id },
                      t("恢复原学号及独立档案", "Restore separate profile") +
                        " " +
                        x.code,
                    )
                  }
                >
                  {t("撤销合并", "Undo merge")} · {x.code} ({x.count})
                </button>
              ))}
            </>
          )}
        </fieldset>
      )}
    </details>
  );
}
export function Closures({
  site,
  group,
  zh,
}: {
  site: string;
  group: string;
  zh: boolean;
}) {
  const t = translate(zh),
    router = useRouter(),
    [busy, start] = useTransition(),
    [list, set] = useState<z.infer<typeof slots>>([]),
    [msg, say] = useState("");
  async function load() {
    const parsed = slots.safeParse(await closureChoices(site, group));
    set(parsed.success ? parsed.data : []);
    if (!parsed.success) say(t("无法读取", "Unavailable"));
  }
  return (
    <details
      data-closures
      onToggle={(e) => {
        if (e.currentTarget.open) start(load);
      }}
    >
      <summary className="cursor-pointer font-bold text-teal-800">
        {t("批量停课与自动补课", "Suspend and reschedule")}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget),
            selected = list.filter((x) => fd.has(x.id)),
            days = Number(fd.get("days")),
            reason = String(fd.get("reason")).trim();
          if (!selected.length || !reason) {
            say(
              t("请选择课次并填写原因", "Select lessons and provide a reason"),
            );
            return;
          }
          if (
            !confirm(
              t(
                "停课并按当地时间顺延，通知家长",
                "Suspend, shift in local time and notify families",
              ) +
                " · " +
                selected.length +
                " × +" +
                days +
                " " +
                t("天", "days") +
                "\n" +
                selected.map((x) => date(x.at)).join("\n"),
            )
          )
            return;
          start(async () => {
            const result = await replaceLessons(site, group, {
              slots: selected,
              days,
              reason,
            });
            say(
              result
                ? t("已安排补课 ", "Replaced lessons ") + result
                : t(
                    "整批未更改，请检查冲突、代课或课次变更。",
                    "No changes. Check conflicts, substitutions or updated lessons.",
                  ),
            );
            await load();
            router.refresh();
          });
        }}
      >
        <fieldset disabled={busy} className={panel}>
          <p>
            {t(
              "限本班未来导入课次。保留原名单、预约、时长和校区，冲突时整批不变。",
              "Future imported lessons only. Keeps roster, duration and campus. Any conflict blocks the batch.",
            )}
          </p>
          {list.map((x) => (
            <label key={x.id}>
              <input type="checkbox" name={x.id} /> {date(x.at)} ·{" "}
              {t("已约", "Booked")} {x.count}
            </label>
          ))}
          <label>
            {t("顺延天数", "Shift days")}
            <input
              type="number"
              name="days"
              defaultValue="7"
              required
              min="1"
              max="365"
            />
          </label>
          <input
            name="reason"
            required
            maxLength={240}
            placeholder={t(
              "停课原因（将通知家庭）",
              "Reason shared with families",
            )}
          />
          <button disabled={!list.length}>
            {t("确认停课并安排补课", "Schedule replacements")}
          </button>
          <p role="status">{busy ? t("处理中…", "Working…") : msg}</p>
        </fieldset>
      </form>
    </details>
  );
}
