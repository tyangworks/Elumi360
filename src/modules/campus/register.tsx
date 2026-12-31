"use client";
import { useState, useTransition } from "react";
import { z } from "zod";
import {
  registerPage,
  registerWrite,
  progressPage,
  confirmLesson,
} from "./register-actions";
const s = z.string(),
  b = z.boolean(),
  base = { id: s, at: s, site: s, title: s, zh: s.nullable() };
const roster = z.object({
  slots: z.array(z.object({ ...base, token: s, started: b, assigned: b })),
  rows: z.array(
    z.object({
      id: s,
      src: s,
      name: s,
      rev: s,
      charge: b.nullish(),
      mark: s,
      early: b,
      note: s.nullable(),
      linked: b,
      acks: z.number(),
    }),
  ),
});
const feed = z.array(
  z.object({
    ...base,
    child: s,
    kind: s,
    cover: b,
    early: b,
    note: s.nullable(),
    ack: s.nullable(),
  }),
);
function label(
  x: { site: string; at: string; zh: string | null; title: string },
  zh: boolean,
) {
  return [
    x.site,
    (zh && x.zh) || x.title,
    new Date(x.at).toLocaleString(zh ? "zh-CN" : "en-CA", {
      timeZone: "America/Toronto",
      timeZoneName: "short",
    }),
  ].join(" · ");
}
const style =
  "min-w-0 space-y-3 rounded-xl border p-4 text-sm [&_button]:rounded-lg [&_button]:border [&_button]:p-2 [&_button]:disabled:opacity-50 [&_summary]:cursor-pointer [&_summary]:text-base [&_summary]:font-semibold";
export function Register({ zh }: { zh: boolean }) {
  const [data, set] = useState<z.infer<typeof roster>>({ slots: [], rows: [] }),
    [id, choose] = useState<string | null>(null),
    [page, go] = useState(1),
    [busy, start] = useTransition(),
    [msg, say] = useState(""),
    [chosen, pick] = useState<string[]>([]);
  const t = (a: string, b: string) => (zh ? a : b);
  const marks: Record<string, string> = {
    present: t("到课", "Present"),
    late: t("迟到", "Late"),
    early: t(
      "记录早退（不重复扣课）",
      "Record early departure · no extra debit",
    ),
    absent: t("缺席", "Absent"),
  };
  const slot = data.slots[0],
    list = data.rows.slice(0, 20),
    selected = list.filter((x) => chosen.includes(x.id));
  async function load(key: string | null, n: number) {
    const res = roster.safeParse(await registerPage(key, n));
    pick([]);
    choose(key);
    go(n);
    if (!res.success || (key && !res.data.slots.length)) {
      set({ slots: [], rows: [] });
      say(
        t("课次或权限已变化，请刷新", "Schedule or access changed. Refresh."),
      );
      return;
    }
    set(res.data);
  }
  function show(key: string | null, n = 1) {
    say("");
    start(() => load(key, n));
  }
  function send(rows: typeof list, mark: string, note?: string) {
    if (
      !slot ||
      !rows.length ||
      !confirm(
        [
          label(slot, zh),
          marks[mark] ?? t("发给家长", "Send feedback"),
          ...rows.map(
            (x) =>
              x.name +
              (mark === "absent" && x.src === "import"
                ? x.charge
                  ? t(" 扣 1", " −1")
                  : t(" 不扣课", " no debit")
                : ""),
          ),
        ].join("\n"),
      )
    )
      return;
    start(async () => {
      const n = await registerWrite(
        slot.id,
        slot.token,
        rows.map(({ id, src, rev }) => ({ id, src, rev, mark, note })),
      );
      say(
        n === null
          ? t(
              "未保存，请核对名单、权限或课时。",
              "Not saved. Check roster, permissions and balance.",
            )
          : t("已保存 ", "Saved ") + n,
      );
      await load(slot.id, page);
    });
  }
  return (
    <details
      data-register
      className={style}
      onToggle={(e) => {
        if (e.currentTarget.open) show(null);
      }}
    >
      <summary>
        {t("统一点名与课后反馈", "Class register and feedback")}
      </summary>
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <p role="status">{busy ? t("处理中…", "Loading…") : msg}</p>
        {!id ? (
          data.slots.slice(0, 20).map((x) => (
            <button
              className="block text-left"
              data-lesson={x.id}
              key={x.id}
              onClick={() => show(x.id)}
            >
              {label(x, zh)} ·{" "}
              {x.started ? t("点名", "Attendance") : t("未开课", "Upcoming")}
            </button>
          ))
        ) : (
          <>
            <button onClick={() => show(null)}>
              {t("返回课次", "All lessons")}
            </button>
            {slot && (
              <>
                <h3 className="font-semibold">{label(slot, zh)}</h3>
                {slot.started && (
                  <div className="space-y-2 rounded-xl bg-teal-50 p-3 text-teal-950">
                    <p>
                      {t(
                        "勾选后按实际情况点名。已点名的更正由机构复核。",
                        "Select students to mark. Ask the provider to review corrections.",
                      )}
                    </p>
                    <button
                      onClick={() =>
                        pick(
                          list
                            .filter((x) => x.mark === "unmarked")
                            .map((x) => x.id),
                        )
                      }
                    >
                      {t("全选本页未点名", "Select unmarked")}
                    </button>
                    <button onClick={() => pick([])}>
                      {t("清空", "Clear")}
                    </button>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(marks)
                        .filter(([k]) => k !== "early")
                        .map(([k, v]) => (
                          <button
                            key={k}
                            disabled={!selected.length}
                            onClick={() => send(selected, k)}
                          >
                            {v} ({selected.length})
                          </button>
                        ))}
                    </div>
                  </div>
                )}
                {list.map((x) => (
                  <article
                    key={x.src + x.id}
                    className="space-y-2 border-t pt-3"
                  >
                    <label className="flex items-center gap-2">
                      {x.mark === "unmarked" && slot.started && (
                        <input
                          type="checkbox"
                          checked={chosen.includes(x.id)}
                          onChange={(ev) =>
                            pick(
                              ev.target.checked
                                ? [...chosen, x.id]
                                : chosen.filter((k) => k !== x.id),
                            )
                          }
                        />
                      )}
                      <strong>{x.name}</strong> ·{" "}
                      {x.src === "web"
                        ? t("线上", "Online")
                        : t("机构", "Roster")}{" "}
                      ·{" "}
                      {x.mark === "unmarked"
                        ? t("待点名", "Unmarked")
                        : marks[x.mark]}{" "}
                      {x.early && t("· 早退", "· Left early")}
                    </label>
                    {!x.early && ["present", "late"].includes(x.mark) && (
                      <button onClick={() => send([x], "early")}>
                        {marks.early}
                      </button>
                    )}
                    {x.note ? (
                      <p className="break-words whitespace-pre-wrap">
                        {x.note} · {t("已确认", "Acknowledgements")} {x.acks}
                      </p>
                    ) : (
                      slot.assigned &&
                      x.linked &&
                      ["late", "present"].includes(x.mark) && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            send(
                              [x],
                              "feedback",
                              String(
                                new FormData(e.currentTarget).get("note"),
                              ).trim(),
                            );
                          }}
                        >
                          <textarea
                            className="w-full rounded border p-2"
                            name="note"
                            required
                            maxLength={1500}
                            aria-label={t("课后反馈", "Feedback")}
                            placeholder={t(
                              "本节表现、练习建议…",
                              "Progress and practice suggestions…",
                            )}
                          />
                          <button>{t("发送课后反馈", "Send feedback")}</button>
                        </form>
                      )
                    )}
                  </article>
                ))}
              </>
            )}
          </>
        )}
        {!busy && !msg && !(id ? list.length : data.slots.length) && (
          <p>{t("暂无可用记录", "No records")}</p>
        )}
        <button disabled={page <= 1} onClick={() => show(id, page - 1)}>
          {t("上一页", "Previous")}
        </button>{" "}
        <button onClick={() => show(id, page)}>{t("刷新", "Refresh")}</button>{" "}
        <button
          disabled={(id ? data.rows : data.slots).length <= 20}
          onClick={() => show(id, page + 1)}
        >
          {t("下一页", "Next")}
        </button>
      </fieldset>
    </details>
  );
}
export function FamilyProgress({ zh }: { zh: boolean }) {
  const [items, set] = useState<z.infer<typeof feed>>([]),
    [page, go] = useState(1),
    [busy, start] = useTransition(),
    [msg, say] = useState("");
  const t = (a: string, b: string) => (zh ? a : b);
  const states: Record<string, string> = {
    pending: t("待审批", "Pending"),
    approved: t("已批准，需确认预约", "Approved · confirm your seat"),
    booked: t("已预约", "Booked"),
    declined: t("未批准", "Declined"),
    withdrawn: t("已撤回或失效", "Withdrawn or expired"),
    feedback: t("课后反馈", "Feedback"),
  };
  function show(n: number, id?: string) {
    start(async () => {
      say("");
      if (id && !(await confirmLesson(id)))
        say(t("确认失败，请刷新", "Unable to confirm"));
      const res = feed.safeParse(await progressPage(n));
      go(n);
      set(res.success ? res.data : []);
      if (!res.success) say(t("读取失败", "Could not load"));
    });
  }
  return (
    <details
      id="progress"
      className={style}
      onToggle={(e) => {
        if (e.currentTarget.open) show(1);
      }}
    >
      <summary>
        {t("补课申请进度与课后反馈", "Makeup progress and feedback")}
      </summary>
      <fieldset disabled={busy} className="space-y-3">
        <p role="status">
          {busy
            ? t("加载中…", "Loading…")
            : msg || (!items.length ? t("暂无记录", "No records") : "")}
        </p>
        {items.slice(0, 20).map((x) => (
          <article key={x.id} className="space-y-2 border-t pt-3">
            <strong>
              {x.child} · {states[x.kind]}
            </strong>
            <p>
              {label(x, zh)} {x.cover && t("· 代课", "· Substitute")}{" "}
              {x.early && t("· 早退", "· Left early")}
            </p>
            {x.note ? (
              <>
                <p className="break-words whitespace-pre-wrap">{x.note}</p>
                {x.ack ? (
                  <p>{t("已确认反馈", "Feedback acknowledged")}</p>
                ) : (
                  <button onClick={() => show(page, x.id)}>
                    {t("确认收到反馈", "Acknowledge feedback")}
                  </button>
                )}
              </>
            ) : (
              <a href="#claims" className="underline">
                {t("管理预约", "Manage booking")}
              </a>
            )}
          </article>
        ))}
        <button disabled={page === 1} onClick={() => show(page - 1)}>
          {t("上一页", "Previous")}
        </button>{" "}
        <button onClick={() => show(page)}>{t("刷新", "Refresh")}</button>{" "}
        <button disabled={items.length <= 20} onClick={() => show(page + 1)}>
          {t("下一页", "Next")}
        </button>
      </fieldset>
    </details>
  );
}
