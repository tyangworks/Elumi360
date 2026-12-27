"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveCommissionRule } from "./rule-actions";
import type { RuleValues } from "./rules";

export function RuleEditor({
  scope,
  values,
  zh,
}: {
  scope: string;
  values: RuleValues;
  zh: boolean;
}) {
  const custom = scope !== "global";
  const [rateInherited, setRateInherited] = useState(
    custom && values.fee_bps === null,
  );
  const [trialInherited, setTrialInherited] = useState(
    custom && values.trial_months === null,
  );
  const [months, setMonths] = useState(String(values.trial_months ?? 0));
  const [pending, transition] = useTransition();
  const [notice, setNotice] = useState("");
  const dated = !trialInherited && Number(months) > 0;
  const inherit = zh ? "沿用全平台设置" : "Use platform settings";
  return (
    <form
      className="border-border bg-surface space-y-6 rounded-2xl border p-6"
      onChange={() => setNotice("")}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (rateInherited) data.set("rate", "inherit");
        if (trialInherited) data.set("months", "inherit");
        if (!dated) data.set("start", "");
        transition(async () => {
          const state = await saveCommissionRule(data).catch(() => "failed");
          setNotice(
            state === "saved"
              ? zh
                ? "设置已保存。"
                : "Settings saved."
              : state === "conflict"
                ? zh
                  ? "设置已更新，请刷新后重试。"
                  : "Settings changed. Reload before saving."
                : state === "invalid"
                  ? zh
                    ? "请核对比例、日期和月份。"
                    : "Check the rate, date and duration."
                  : zh
                    ? "保存失败，请稍后重试。"
                    : "Could not save. Please retry.",
          );
        });
      }}
    >
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="revision" value={values.revision} />
      <fieldset disabled={pending} className="space-y-3">
        <legend className="font-semibold">
          {zh ? "常规佣金" : "Standard commission"}
        </legend>
        {custom ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={rateInherited}
              onChange={(event) => setRateInherited(event.target.checked)}
            />
            {inherit}
          </label>
        ) : null}
        <label className="block text-sm">
          {zh ? "佣金比例（0–50%）" : "Commission rate (0–50%)"}
          <Input
            name="rate"
            type="number"
            step="0.01"
            min="0"
            max="50"
            disabled={rateInherited}
            required
            defaultValue={values.fee_bps === null ? "" : values.fee_bps / 100}
            className="mt-2 max-w-xs"
          />
        </label>
      </fieldset>
      <fieldset
        disabled={pending}
        className="border-border space-y-3 border-t pt-4"
      >
        <legend className="font-semibold">
          {zh ? "入驻免佣体验期" : "Commission-free trial"}
        </legend>
        {custom ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={trialInherited}
              onChange={(event) => setTrialInherited(event.target.checked)}
            />
            {inherit}
          </label>
        ) : null}
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <label>
            {zh ? "体验月数（0 表示关闭）" : "Months (0 disables trial)"}
            <Input
              className="mt-2"
              type="number"
              min="0"
              step="1"
              name="months"
              required
              disabled={trialInherited}
              value={months}
              onChange={(event) => setMonths(event.target.value)}
            />
          </label>
          <label>
            {zh ? "开始日期（UTC）" : "Start date (UTC)"}
            <Input
              className="mt-2"
              type="date"
              name="start"
              disabled={!dated}
              required={dated}
              defaultValue={values.trial_start ?? ""}
            />
          </label>
        </div>
        <p className="text-muted text-sm">
          {zh
            ? "例如 1 月 1 日开始，体验 3 个月，4 月 1 日起恢复常规费率。已创建订单金额不变。"
            : "For example, a three-month trial starting January 1 ends April 1. Existing orders keep their original amounts."}
        </p>
      </fieldset>
      <Button type="submit" disabled={pending}>
        {pending
          ? zh
            ? "保存中…"
            : "Saving…"
          : custom
            ? zh
              ? "保存机构设置"
              : "Save provider settings"
            : zh
              ? "保存全平台设置"
              : "Save platform settings"}
      </Button>
      <p role="status">{notice}</p>
    </form>
  );
}
