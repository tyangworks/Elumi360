import { z } from "zod";
const hours = z.number().int().min(0).max(8760);
const days = z.number().int().min(1).max(3650);
export const rulesSchema = z.object({
  allow_leave: z.boolean().default(true),
  leave_hours: hours.default(0),
  allow_makeup: z.boolean().default(true),
  makeup_days: days.nullable().default(null),
  allow_cancel: z.boolean().default(true),
  cancel_hours: hours.nullable().default(null),
  charge_absent: z.boolean().default(false),
  validity_days: days.nullable().default(null),
  revision: z.uuid().optional(),
});
export type Rules = z.infer<typeof rulesSchema>;
export const packAction = z
  .object({
    id: z.uuid(),
    token: z.uuid(),
    action: z.enum(["renew", "extend", "gift", "freeze", "resume"]),
    units: z.number().int().min(0).max(100000),
    days: z.number().int().min(0).max(3650),
  })
  .refine((x) => {
    switch (x.action) {
      case "renew":
        return x.units > 0;
      case "extend":
        return x.days > 0 && !x.units;
      case "gift":
        return x.units > 0 && !x.days;
      default:
        return !x.days && !x.units;
    }
  });
export function canCancel(
  r: Rules | undefined,
  start: string | undefined,
  now: number,
) {
  if (!r) return true;
  return (
    r.allow_cancel &&
    (r.cancel_hours === null ||
      (!!start && Date.parse(start) - r.cancel_hours * 3600000 > now))
  );
}
export function describeRules(r: Rules, zh: boolean) {
  const t = (a: string, b: string) => (zh ? a : b);
  return [
    !r.allow_leave
      ? t("不接受请假", "No leave")
      : r.leave_hours
        ? t(
            "请假需提前 " + r.leave_hours + " 小时",
            "Leave at least " + r.leave_hours + "h ahead",
          )
        : t("开课前可请假", "Leave before class"),
    !r.allow_leave
      ? null
      : !r.allow_makeup
        ? t("请假不含补课", "No makeup")
        : r.makeup_days
          ? t(
              "补课须在原课结束后 " +
                r.makeup_days +
                " 天内完成安排（按补课开始时间）",
              "Makeup must start no later than " +
                r.makeup_days +
                " days after the original lesson",
            )
          : t("批准后可选补课", "Makeup after approval"),
    !r.allow_cancel
      ? t("不可自行取消或转班", "No self-cancellation or transfer")
      : r.cancel_hours === null
        ? t("允许取消", "Cancellation allowed")
        : r.cancel_hours
          ? t(
              "取消或转班需提前 " + r.cancel_hours + " 小时",
              "Cancel or transfer at least " + r.cancel_hours + "h ahead",
            )
          : t("开课前可取消或转班", "Cancel or transfer before class"),
    r.charge_absent
      ? t("缺席扣 1 课时", "Absence costs one credit")
      : t("缺席不扣课时", "No absence deduction"),
  ]
    .filter(Boolean)
    .join(" · ");
}

export const labels: Record<string, string[]> = {
  freeze: ["冻结", "Freeze"],
  resume: ["解冻", "Resume"],
  gift: ["赠课", "Gift"],
  extend: ["延期", "Extend"],
  renew: ["续包", "Renew"],
};
