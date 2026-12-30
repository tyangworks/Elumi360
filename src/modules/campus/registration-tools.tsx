"use client";
import { BookingPanel } from "./booking-panel";
import { Timeline } from "./sharing";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { manageRegistration } from "./claims";
import type { Result } from "./model";
export function RegistrationTools({
  r,
  targets,
  t,
}: {
  r: Result["rows"][number];
  targets: { id: string; title: string }[];
  t: (a: string, b: string) => string;
}) {
  const router = useRouter();
  const [busy, start] = useTransition(),
    [message, setMessage] = useState(""),
    [key, setKey] = useState({ version: "", code: "" });
  const linked = r.claim === "linked",
    pending = r.claim === "pending";
  function run(action: string, form = new FormData()) {
    if (
      action === "retain" &&
      !confirm(
        t(
          "原预约保留原时间和校区，签到从转班后余额扣除，确认？",
          "Keep original dates and locations and charge the transferred balance?",
        ),
      )
    )
      return;
    const enrollment =
      action === "retain" || action === "join" || action === "transfer";
    const destination = targets.find(
      (x) => x.id === form.get("destination"),
    )?.title;
    const label =
      action === "join"
        ? t("加报，独立课时", "Add class with separate credits") +
          " " +
          form.get("units")
        : action === "transfer" || action === "retain"
          ? t("转班，承接剩余课时", "Transfer remaining credits") +
            " " +
            r.balance
          : action === "invite"
            ? t("生成新码，旧码作废", "Issue code and invalidate previous code")
            : linked
              ? t(
                  "解除此学号所有班级的家长关联",
                  "Unlink family for all classes",
                )
              : t("撤销邀请", "Revoke invitation");
    if (
      !confirm(
        [r.name, r.code, label, destination || form.get("email")]
          .filter(Boolean)
          .join(" · "),
      )
    )
      return;
    start(async () => {
      setKey({ version: "", code: "" });
      const result = await manageRegistration(
        r.id,
        (enrollment ? r.revision : r.claimVersion)!,
        action,
        form,
      );
      if (result.error) {
        setMessage(
          result.error === "23505"
            ? t("已在目标班级", "Already enrolled")
            : result.error === "P0021"
              ? t("限同一课程转班", "Transfer within the same program only")
              : result.error === "P0022"
                ? t("请先完成点名", "Complete attendance first")
                : t(
                    "未保存，请刷新并核对输入及权限",
                    "Refresh and check inputs and permissions.",
                  ),
        );
        return;
      }
      if (result.secret)
        setKey({ version: r.claimVersion!, code: result.secret });
      setMessage(result.secret ? "" : t("已保存", "Saved"));
      router.refresh();
    });
  }
  return (
    <details
      className="my-2 text-sm"
      onToggle={(e) => {
        if (!e.currentTarget.open) setKey({ version: "", code: "" });
      }}
    >
      <summary className="cursor-pointer font-semibold text-teal-800">
        {linked
          ? t("已关联", "Linked")
          : pending
            ? t("待认领", "Pending claim")
            : t("邀请家长", "Invite family")}{" "}
        · {t("加报与转班", "Enrollment options")}
      </summary>
      <fieldset
        disabled={busy}
        className="my-3 grid min-w-0 gap-3 rounded-lg bg-slate-50 p-3 [&_button]:rounded [&_button]:border [&_button]:p-2 [&_input]:w-full [&_input]:p-2"
      >
        {!linked && (
          <form action={(form) => run("invite", form)} className="space-y-2">
            <label>
              {t("家长验证邮箱", "Verified parent email")}
              <input required type="email" name="email" maxLength={254} />
            </label>
            <p>
              {t(
                "关联该学号全部班级。请私下交付认领码，7 天内有效，不自动发邮件。",
                "Links all classes for this ID. Share the code privately within 7 days. No email is sent.",
              )}
            </p>
            <button>
              {pending
                ? t("重新生成", "Replace code")
                : t("生成认领码", "Create code")}
            </button>
          </form>
        )}
        {key.code && !linked && (pending || key.version === r.claimVersion) && (
          <output className="font-mono break-all select-all" data-claim-code>
            {key.code}
          </output>
        )}
        {(pending || linked) && (
          <button
            type="button"
            onClick={() => run(linked ? "unlink" : "revoke")}
          >
            {linked
              ? t("解除关联", "Unlink family")
              : t("撤销邀请", "Revoke invitation")}
          </button>
        )}
        {!!targets.length && (
          <form
            className="grid min-w-0 gap-2 border-t pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)
                  ?.value,
                new FormData(e.currentTarget),
              );
            }}
          >
            <label>
              {t("目标校区与班级", "Destination")}
              <select
                className="w-full p-2"
                name="destination"
                required
                defaultValue=""
              >
                <option value="">{t("请选择", "Choose a class")}</option>
                {targets.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("新班独立课时（仅加报）", "Opening credits (add only)")}
              <input
                type="number"
                min="0"
                max="100000"
                defaultValue="0"
                name="units"
              />
            </label>
            <button value="join">{t("加报班级", "Add class")}</button>
            <button value="transfer" disabled={r.held > 0}>
              {t("同课程转班并承接余额", "Transfer with balance")}
            </button>
            {r.held > 0 && (
              <button value="retain">
                {t("保留原预约并转班", "Transfer and keep bookings")}
              </button>
            )}
            <p>
              {t(
                "已开始的课次须先点名。保留的原班预约请在下方历史记录点名。",
                "Mark started lessons first. Use history for retained bookings.",
              )}
            </p>
          </form>
        )}
        <BookingPanel
          student={r.id}
          zh={t("zh", "en") === "zh"}
          targets={targets}
        />
        <Timeline student={r.id} zh={t("zh", "en") === "zh"} />
        <p role="status">{message}</p>
      </fieldset>
    </details>
  );
}
