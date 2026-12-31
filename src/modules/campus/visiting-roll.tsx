"use client";
import { Register } from "./register";
import { useState, useTransition } from "react";
import { z } from "zod";
import { markVisitor, visitingRoll } from "./inbox-actions";
const rows = z.array(
  z.object({
    id: z.uuid(),
    slot: z.uuid(),
    at: z.string(),
    student: z.string(),
    site: z.string(),
    session: z.string(),
    zh: z.string().nullable(),
    started: z.boolean(),
  }),
);
export function VisitingRoll({ zh }: { zh: boolean }) {
  const [page, go] = useState(1),
    [items, set] = useState<z.infer<typeof rows>>([]),
    [busy, start] = useTransition(),
    [msg, say] = useState("");
  const t = (cn: string, en: string) => (zh ? cn : en);
  async function load(n: number) {
    const res = rows.safeParse(await visitingRoll(n));
    if (!res.success) {
      set([]);
      say(t("名单读取失败，请重试", "Unable to load roster. Retry."));
      return;
    }
    if (!res.data.length && n > 1) {
      await load(n - 1);
      return;
    }
    set(res.data);
    go(n);
  }
  function show(n: number) {
    say("");
    start(() => load(n));
  }
  return (
    <>
      <Register zh={zh} />
      <details
        className="rounded-xl border p-4"
        data-visitors
        onToggle={(e) => {
          if (e.currentTarget.open) show(1);
        }}
      >
        <summary className="cursor-pointer font-semibold text-teal-800">
          {t("跨班补课签到", "Visiting attendance")}
        </summary>
        <fieldset
          disabled={busy}
          className="mt-3 min-w-0 space-y-3 [&_button]:rounded-lg [&_button]:border [&_button]:p-2"
        >
          <p role="status">{busy ? t("加载中…", "Loading…") : msg}</p>
          {!items.length && !busy && !msg && (
            <p>
              {t(
                "暂无获授权且待签到的跨班学员",
                "No visiting students awaiting your check-in.",
              )}
            </p>
          )}
          {items.slice(0, 20).map((x) => {
            const label =
              x.student +
              " · " +
              x.site +
              " · " +
              ((zh && x.zh) || x.session) +
              " · " +
              new Date(x.at).toLocaleString(zh ? "zh-CN" : "en-CA", {
                timeZone: "America/Toronto",
                timeZoneName: "short",
              });
            return (
              <article
                key={x.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-2"
              >
                <span>{label}</span>
                {x.started ? (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          label +
                            t(
                              " 确认到课并扣 1 课时？",
                              " Present and deduct one credit?",
                            ),
                        )
                      )
                        start(async () => {
                          const ok = await markVisitor(x.id, x.slot);
                          say(
                            ok
                              ? t(
                                  "签到成功，已扣 1 课时",
                                  "Checked in · 1 credit used",
                                )
                              : t(
                                  "未重复扣课，请核对签到、课次及权限",
                                  "Not saved. Check attendance, schedule and access.",
                                ),
                          );
                          await load(page);
                        });
                    }}
                  >
                    {t("确认到课", "Mark visiting student present")}
                  </button>
                ) : (
                  t("未开课", "Not started")
                )}
              </article>
            );
          })}
          <button disabled={page === 1} onClick={() => show(page - 1)}>
            {t("上一页", "Previous")}
          </button>{" "}
          <button onClick={() => show(page)}>{t("刷新", "Refresh")}</button>{" "}
          <button disabled={items.length <= 20} onClick={() => show(page + 1)}>
            {t("下一页", "Next")}
          </button>
        </fieldset>
      </details>
    </>
  );
}
