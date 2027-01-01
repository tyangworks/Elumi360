"use client";
import { useState, useTransition, useRef } from "react";
import { z } from "zod";
import { conversation, growth } from "./register-actions";
const s = z.string(),
  n = z.number();
const thread = z.object({
  mark: s,
  messages: z.array(z.object({ id: s, at: s, parent: z.boolean(), body: s })),
});
const stats = z.array(
  z.object({
    id: s,
    name: s,
    program: s,
    provider: s,
    title: s,
    zh: s.nullable(),
    attended: n,
    absent: n,
    late: n,
    early: n,
    feedback: n,
    last: s.nullable(),
    latest: s.nullable(),
  }),
);
export function Discussion({ id, zh }: { id: string; zh: boolean }) {
  const [data, set] = useState<z.infer<typeof thread> | null>(null),
    [draft, edit] = useState(""),
    [page, go] = useState(1),
    [busy, start] = useTransition(),
    [error, fail] = useState(false);
  const key = useRef("");
  const t = (cn: string, en: string) => (zh ? cn : en);
  function load(num: number, send = false) {
    start(async () => {
      fail(false);
      try {
        if (send && !key.current) key.current = crypto.randomUUID();
        const res = thread.safeParse(
          await conversation(
            id,
            num,
            send ? { text: draft.trim(), key: key.current } : undefined,
          ),
        );
        if (!res.success) {
          fail(true);
          return;
        }
        if (send) {
          edit("");
          key.current = "";
        }
        set(res.data);
        go(num);
      } catch {
        fail(true);
      }
    });
  }
  return (
    <details
      className="mt-3 rounded-lg border p-3"
      data-thread
      onToggle={(e) => {
        e.stopPropagation();
        if (e.currentTarget.open) load(1);
      }}
    >
      <summary>{t("家校沟通", "Lesson conversation")}</summary>
      <fieldset disabled={busy} className="min-w-0 space-y-2 pt-2">
        {error && (
          <p role="alert">
            {t(
              "未能确认操作，请刷新后重试",
              "Could not confirm. Refresh and retry.",
            )}
          </p>
        )}
        {data && ["absent", "unmarked"].includes(data.mark) && (
          <p>
            {t(
              "考勤已更正，原反馈留档",
              "Attendance changed. Previous feedback retained.",
            )}
          </p>
        )}
        <p>
          {t(
            "当前监护人和任课教师可见",
            "Visible to current guardians and the assigned teacher.",
          )}
        </p>
        {!data && busy && (
          <p role="status">{t("正在读取对话…", "Loading conversation…")}</p>
        )}
        {data && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load(1, true);
            }}
          >
            <textarea
              className="w-full rounded border p-2"
              aria-label={t("回复内容", "Reply text")}
              required
              maxLength={1000}
              value={draft}
              onChange={(e) => {
                key.current = "";
                edit(e.target.value);
              }}
            />
            <button disabled={!draft.trim()}>
              {t("发送回复", "Send reply")}
            </button>
          </form>
        )}
        {data?.messages.slice(0, 20).map((x) => (
          <div key={x.id} className="border-t pt-2">
            <small>
              {x.parent ? t("家长", "Guardian") : t("教师", "Teacher")} ·{" "}
              {new Date(x.at).toLocaleString(zh ? "zh-CN" : "en-CA")}
            </small>
            <p className="break-words whitespace-pre-wrap">{x.body}</p>
          </div>
        ))}
        <button onClick={() => load(1)}>
          {t("刷新回复", "Refresh replies")}
        </button>
        {page > 1 && (
          <button onClick={() => load(page - 1)}>{t("较新", "Newer")}</button>
        )}
        {!!data && data.messages.length > 20 && (
          <button onClick={() => load(page + 1)}>{t("更早", "Older")}</button>
        )}
      </fieldset>
    </details>
  );
}
export function Growth({ zh }: { zh: boolean }) {
  const [items, set] = useState<z.infer<typeof stats> | null>(null),
    [busy, start] = useTransition();
  const t = (cn: string, en: string) => (zh ? cn : en);
  return (
    <details
      data-growth
      className="rounded-xl border p-4"
      onToggle={(e) => {
        if (e.currentTarget.open)
          start(async () => {
            const a = stats.safeParse(await growth());
            set(a.success ? a.data : null);
          });
      }}
    >
      <summary className="cursor-pointer font-semibold">
        {t("学员成长档案", "Learning progress")}
      </summary>
      {busy
        ? t("加载中…", "Loading…")
        : !items
          ? t("读取失败，请重试", "Unable to load. Retry.")
          : !items.length
            ? t("暂无已开始课程", "No lessons started")
            : items.map((x) => (
                <article
                  key={x.id + x.program}
                  className="mt-3 space-y-2 border-t pt-3 text-sm"
                >
                  <h3 className="font-semibold">
                    {x.name} · {x.provider} · {(zh && x.zh) || x.title}
                  </h3>
                  <p>
                    {t("到课", "Attended")} {x.attended} · {t("迟到", "Late")}{" "}
                    {x.late} · {t("早退", "Left early")} {x.early} ·{" "}
                    {t("缺席", "Absent")} {x.absent} · {t("反馈", "Feedback")}{" "}
                    {x.feedback}
                  </p>
                  {x.last && (
                    <p>
                      {t("最近到课", "Last attended")}{" "}
                      {new Date(x.last).toLocaleDateString(
                        zh ? "zh-CN" : "en-CA",
                        { timeZone: "America/Toronto" },
                      )}
                    </p>
                  )}
                  {x.latest && (
                    <p className="break-words whitespace-pre-wrap">
                      {t("最近反馈", "Latest feedback")} · {x.latest}
                    </p>
                  )}
                </article>
              ))}
    </details>
  );
}
