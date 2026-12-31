"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { z } from "zod";
import { respond } from "./inbox-actions";
const s = z.string(),
  schema = z.object({
    checks: z.array(
      z.object({
        id: s,
        provider: s,
        child: s,
        approved: z.boolean().nullable(),
        until: s,
      }),
    ),
    receipts: z.array(
      z.object({
        id: s,
        child: s,
        ack: s.nullable(),
        enBody: s.optional(),
        zhBody: s.optional(),
        campus: s,
        course: s,
        zh: s.nullable(),
      }),
    ),
  });
export function FamilyInbox({
  data,
  zh,
  notes,
}: {
  data: unknown;
  zh: boolean;
  notes: { id: string; body: string }[];
}) {
  const t = (a: string, b: string) => (zh ? a : b),
    router = useRouter(),
    [busy, start] = useTransition(),
    [msg, say] = useState("");
  const result = schema.safeParse(data);
  if (!result.success)
    return (
      <p role="alert">
        {t("授权和回执暂时不可用", "Approvals and receipts unavailable")}
      </p>
    );
  const { checks, receipts } = result.data;
  const pending = receipts.filter((x) => !x.ack);
  if (!receipts.length && !checks.length && !msg) return null;
  function send(id: string, action: "ack" | "allow" | "deny", code = "") {
    if (
      action !== "ack" &&
      !confirm(
        action === "allow"
          ? t(
              "确认是同一个孩子，并允许所有当前监护人查看副档学习历史？",
              "Same child? Share the secondary history with all current guardians?",
            )
          : t("拒绝本次档案合并？", "Decline this merge?"),
      )
    )
      return;
    start(async () => {
      const ok = await respond(id, action, code);
      say(
        ok
          ? t("已记录", "Recorded")
          : t(
              "未保存，请核对学号、有效期及权限。",
              "Check the ID, deadline and permissions.",
            ),
      );
      router.refresh();
    });
  }
  const date = (v: string) =>
    new Date(v).toLocaleString(zh ? "zh-CN" : "en-CA", {
      timeZone: "America/Toronto",
      timeZoneName: "short",
    });
  return (
    <fieldset
      data-tasks
      disabled={busy}
      className="min-w-0 space-y-3 rounded-xl border p-4 text-sm [&_button]:rounded [&_button]:border [&_button]:p-2"
    >
      <legend className="font-bold">
        {t("授权与停课确认", "Approvals and schedule receipts")}
      </legend>
      {checks.map((x) => (
        <form
          key={x.id}
          className="space-y-2 border-b pb-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(
              x.id,
              "allow",
              String(new FormData(e.currentTarget).get("code")),
            );
          }}
        >
          <h2 className="font-semibold">
            {x.provider} · {x.child}
          </h2>
          <p>
            {t(
              "仅在核对是同一孩子后输入机构提供的副档学号。授权截止",
              "Only enter the secondary ID after verifying the child with the provider. Expires",
            )}{" "}
            {date(x.until)}
          </p>
          <div className="flex flex-wrap gap-2">
            {x.approved ? (
              <strong>
                {t(
                  "已授权，等待其他监护人或机构完成",
                  "Authorized, awaiting completion",
                )}
              </strong>
            ) : (
              <>
                <input
                  className="min-w-0 rounded border p-2"
                  name="code"
                  placeholder={t("副档学号", "Secondary student ID")}
                  required
                  maxLength={48}
                />
                <button>{t("确认授权", "Authorize merge")}</button>
              </>
            )}
            <button type="button" onClick={() => send(x.id, "deny")}>
              {t("拒绝或撤回", "Decline or withdraw")}
            </button>
          </div>
        </form>
      ))}
      <p>
        {t("待确认停课安排", "Pending schedule receipts")} {pending.length}
      </p>
      {pending.map((x) => (
        <div key={x.id} className="space-y-2 border-t pt-2">
          <strong>
            {x.child} · {x.campus} · {(zh && x.zh) || x.course}
          </strong>
          <p>
            {(zh ? x.zhBody : x.enBody) ??
              notes.find((n) => n.id === x.id)?.body}
          </p>
          <button type="button" onClick={() => send(x.id, "ack")}>
            {t("确认收到", "Acknowledge")}
          </button>
        </div>
      ))}
      {!!receipts.length && (
        <a
          className="font-semibold text-teal-800 underline"
          href="/account/family#claims"
        >
          {t("前往孩子档案选择补课时间", "Choose a makeup time in Family")}
        </a>
      )}
      <details>
        <summary>
          {t("已确认", "Acknowledged")} {receipts.length - pending.length}
        </summary>
        {receipts.map(
          (x) =>
            x.ack && (
              <p key={x.id}>
                {x.child} · {x.campus} ·{" "}
                {(zh ? x.zhBody : x.enBody) ??
                  notes.find((n) => n.id === x.id)?.body}{" "}
                · {date(x.ack)}
              </p>
            ),
        )}
      </details>
      <p role="status">{msg}</p>
    </fieldset>
  );
}
