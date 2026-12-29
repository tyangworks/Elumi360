"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveRules, updatePack } from "./management";
import { describeRules, type Rules } from "./rules";
const input = "border border-border bg-surface rounded-lg p-2 min-h-11 w-full";
function useSave(zh: boolean) {
  const router = useRouter(),
    [pending, begin] = useTransition(),
    [notice, set] = useState("");
  function run(work: () => Promise<boolean>) {
    set("");
    begin(async () => {
      let ok = false;
      try {
        ok = await work();
      } catch {
        ok = false;
      }
      set(
        ok
          ? zh
            ? "已保存"
            : "Saved"
          : zh
            ? "未能确认，已刷新。请核对最新状态和权限。"
            : "Could not confirm. Check the refreshed status and permissions.",
      );
      router.refresh();
    });
  }
  return {
    run,
    pending,
    message: (
      <p role="status" className="text-sm font-medium">
        {notice}
      </p>
    ),
  };
}
export function RulesEditor({
  provider,
  r,
  zh,
}: {
  provider: string;
  r: Rules;
  zh: boolean;
}) {
  const { run, pending, message } = useSave(zh);
  const t = (a: string, b: string) => (zh ? a : b);
  const check = (key: keyof Rules, label: string) => (
    <label className="flex items-center gap-2">
      <input name={key} type="checkbox" defaultChecked={!!r[key]} />
      {label}
    </label>
  );
  const number = (key: keyof Rules, label: string, day = false) => (
    <label>
      {label}
      <input
        className={input}
        name={key}
        type="number"
        min={day ? 1 : 0}
        max={day ? 3650 : 8760}
        defaultValue={String(r[key] ?? "")}
        placeholder={t("留空不限", "No limit")}
      />
    </label>
  );
  return (
    <details className="dashboard-card space-y-3 p-4" id="booking-rules">
      <summary className="cursor-pointer font-semibold">
        {t("预约、请假与课时规则", "Booking and credit rules")}
      </summary>
      <p className="text-sm">{describeRules(r, zh)}</p>
      <form
        key={r.revision}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(() => saveRules(provider, f));
        }}
      >
        <input type="hidden" value={r.revision ?? ""} name="revision" />
        <fieldset
          disabled={pending}
          className="grid gap-4 text-sm md:grid-cols-2"
        >
          {check("allow_leave", t("允许家长申请请假", "Allow leave requests"))}
          {number("leave_hours", t("请假提前小时数", "Leave notice in hours"))}
          {check(
            "allow_makeup",
            t("批准请假后可补课", "Allow makeup after approval"),
          )}
          {number(
            "makeup_days",
            t("原课结束后补课期限（天）", "Makeup window in days"),
            true,
          )}
          {check(
            "allow_cancel",
            t("允许家长取消预约或转班", "Allow cancellation or transfer"),
          )}
          {number(
            "cancel_hours",
            t("取消或转班提前小时数", "Cancellation notice in hours"),
          )}
          {check(
            "charge_absent",
            t("缺席扣 1 课时", "Deduct one credit for absence"),
          )}
          {number(
            "validity_days",
            t("新课时包有效天数", "New pack validity in days"),
            true,
          )}
        </fieldset>
        <p className="text-muted my-3 text-sm">
          {t(
            "仅影响之后的报名和新开课时包。有效期从首次确认报名起算，已有预约及余额不变。",
            "Applies to future bookings and newly activated packs. Validity starts on first confirmation. Existing bookings and balances are unchanged.",
          )}
        </p>
        <Button disabled={pending} type="submit">
          {t("保存预约规则", "Save booking rules")}
        </Button>
        {message}
      </form>
    </details>
  );
}
import { labels } from "./rules";
export function PackControls({
  id,
  token,
  expired,
  frozen,
  limited,
  zh,
}: {
  id: string;
  token: string;
  expired: boolean;
  frozen: boolean;
  limited: boolean;
  zh: boolean;
}) {
  const [action, select] = useState(frozen ? "resume" : "renew");
  const { pending, message, run } = useSave(zh);
  const t = (a: string, b: string) => (zh ? a : b);
  const label = labels[action][zh ? 0 : 1];
  return (
    <details>
      <summary className="cursor-pointer font-medium">
        {t("管理课时包", "Manage pack")}
      </summary>
      <form
        className="mt-2 space-y-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            units = Number(f.get("units")),
            days = Number(f.get("days"));
          const description = [
            label,
            units
              ? t("增加 " + units + " 课时", "Add " + units + " credits")
              : "",
            days ? t("延长 " + days + " 天", "Extend " + days + " days") : "",
          ]
            .filter(Boolean)
            .join(" · ");
          if (confirm(description + "?"))
            run(() => updatePack({ id, token, action, units, days }));
        }}
      >
        <select
          name="pack_action"
          className={input}
          aria-label={t("课时操作", "Pack action")}
          value={action}
          onChange={(e) => select(e.target.value)}
        >
          {(frozen
            ? ["resume"]
            : [
                "renew",
                ...(expired ? [] : ["gift", "freeze"]),
                ...(limited ? ["extend"] : []),
              ]
          ).map((k) => (
            <option value={k} key={k}>
              {labels[k][zh ? 0 : 1]}
            </option>
          ))}
        </select>
        {(action === "renew" || action === "gift") && (
          <label className="block">
            {t("增加课时", "Credits to add")}
            <input
              required
              type="number"
              name="units"
              className={input}
              min={1}
              max={100000}
            />
          </label>
        )}
        {limited && (action === "renew" || action === "extend") && (
          <label className="block">
            {t("延长天数", "Days to add")}
            <input
              type="number"
              name="days"
              className={input}
              required={expired || action === "extend"}
              min={1}
              max={3650}
            />
          </label>
        )}
        <p>
          {t(
            "不发起扣款。续包保留余额，过期后从今天起延长。冻结只暂停新预约及有效期，已有预约保留。",
            "No payment is taken. Renewals keep unused credits. Expired packs extend from today. Freezing pauses validity and new bookings, keeping existing reservations.",
          )}
        </p>
        <Button disabled={pending} type="submit">
          {label}
        </Button>
        {message}
      </form>
    </details>
  );
}
