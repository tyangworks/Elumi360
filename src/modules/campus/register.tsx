"use client";
import { useState, useTransition } from "react";
import { Discussion } from "./learning";
import { reviewMark } from "./register-actions";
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
  slots: z.array(
    z.object({
      ...base,
      owner: b,
      today: b,
      reviews: z.number(),
      token: s,
      started: b,
      assigned: b,
    }),
  ),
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
      code: s,
      version: s.nullable(),
      detail: s.nullable(),
      review: z
        .object({
          id: s,
          state: s,
          reason: s,
          old: s,
          next: s,
          delta: z.number().nullable(),
        })
        .nullable(),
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
  const [query, search] = useState(""),
    [view, filter] = useState("all");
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
  async function load(key: string | null, n: number, tab = view, q = query) {
    const res = roster.safeParse(await registerPage(key, n, tab, q));
    search(q);
    filter(tab);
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
  type Row = z.infer<typeof roster>["rows"][number];
  function fix(x: Row, action: string, extra: Record<string, string> = {}) {
    if (
      !slot ||
      !confirm(
        x.name +
          " · " +
          (action === "request"
            ? t("提交考勤更正", "Submit correction")
            : action === "accepted"
              ? t(
                  "确认调整考勤及课时？",
                  "Apply correction and adjust balance?",
                )
              : t("拒绝更正？", "Decline correction?")),
      )
    )
      return;
    start(async () => {
      const ok = await reviewMark(slot.id, {
        id: x.id,
        src: x.src,
        version: x.version ?? "",
        request: x.review?.id ?? "",
        action,
        ...extra,
      });
      say(
        ok
          ? t("已更新考勤复核", "Review updated")
          : t("状态已变化或无权限，请核对", "Check status and permission"),
      );
      await load(slot.id, page);
    });
  }
  function show(
    key: string | null,
    n = 1,
    tab = key === id ? view : "all",
    q = key === id ? query : "",
  ) {
    say("");
    start(() => load(key, n, tab, q));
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
      id="register"
      data-register
      className={style}
      onToggle={(e) => {
        if (e.target === e.currentTarget && e.currentTarget.open) show(null);
      }}
    >
      <summary>
        {t("统一点名与课后反馈", "Class register and feedback")}
      </summary>
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <p role="status">{busy ? t("处理中…", "Loading…") : msg}</p>
        <div className="flex flex-wrap gap-1">
          {Object.entries({
            all: t("全部", "All"),
            ...(!id ? { today: t("今日课程", "Today") } : {}),
            pending: t("待点名", "Unmarked"),
            feedback: t("待反馈", "Feedback due"),
            review: t("待复核", "Corrections"),
          }).map(([k, v]) => (
            <button
              key={k}
              aria-pressed={view === k}
              className="min-h-11 aria-pressed:bg-teal-800 aria-pressed:text-white"
              onClick={() => show(id, 1, k)}
            >
              {v}
            </button>
          ))}
        </div>
        {id && (
          <form
            key={id + query}
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              show(
                id,
                1,
                view,
                String(new FormData(e.currentTarget).get("q") ?? ""),
              );
            }}
          >
            <input
              className="min-w-0 flex-1 rounded border p-2 text-base"
              placeholder={t("姓名或学号", "Name or code")}
              name="q"
              defaultValue={query}
              maxLength={100}
            />
            <button>{t("搜索", "Search")}</button>
            {query && (
              <button type="button" onClick={() => show(id, 1, view, "")}>
                {t("重置", "Reset")}
              </button>
            )}
          </form>
        )}
        {!id ? (
          data.slots.slice(0, 20).map((x) => (
            <button
              className="block text-left"
              data-lesson={x.id}
              key={x.id}
              onClick={() => show(x.id)}
            >
              {x.today && t("今天 · ", "Today · ")}
              {label(x, zh)} ·{" "}
              {x.reviews > 0 && t("待复核 ", "Reviews ") + x.reviews + " · "}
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
                  <div className="sticky top-0 z-10 space-y-1 rounded-xl bg-teal-50 p-2 text-teal-950 shadow-sm">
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
                    <label className="flex min-h-12 flex-wrap items-center gap-2 break-all [&_input]:size-5">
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
                      <strong>{x.name}</strong> · {x.code} ·{" "}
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
                    {x.review && (
                      <p className="break-words">
                        {t("复核", "Review")} ·{" "}
                        {marks[x.review.old] ?? x.review.old} →{" "}
                        {marks[x.review.next] ?? t("待点名", "Unmarked")} ·{" "}
                        {
                          (
                            {
                              accepted: t("已通过", "Accepted"),
                              declined: t("已拒绝", "Declined"),
                              pending: t("待审核", "Pending"),
                              stale: t("已失效", "Stale"),
                            } as Record<string, string>
                          )[x.review.state]
                        }{" "}
                        · {x.review.reason}{" "}
                        {x.review.delta != null &&
                          t("课时变化 ", "Credit change ") + x.review.delta}
                      </p>
                    )}
                    {x.review?.state === "pending"
                      ? slot.owner && (
                          <div>
                            <button onClick={() => fix(x, "accepted")}>
                              {t("批准考勤更正", "Approve correction")}
                            </button>
                            <button onClick={() => fix(x, "declined")}>
                              {t("拒绝更正", "Decline correction")}
                            </button>
                          </div>
                        )
                      : x.mark !== "unmarked" && (
                          <details
                            data-fix
                            onToggle={(event) => event.stopPropagation()}
                          >
                            <summary>
                              {t("更正考勤", "Correct attendance")}
                            </summary>
                            <form
                              className="flex flex-wrap gap-2"
                              onSubmit={(e) => {
                                e.preventDefault();
                                const d = new FormData(e.currentTarget);
                                fix(x, "request", {
                                  mark: String(d.get("mark")),
                                  reason: String(d.get("reason")).trim(),
                                });
                              }}
                            >
                              <select
                                aria-label={t("更正为", "New attendance")}
                                name="mark"
                              >
                                {Object.entries({
                                  ...marks,
                                  unmarked: t("撤销签到", "Undo check-in"),
                                })
                                  .filter(
                                    ([k]) => k !== "early" && k !== x.mark,
                                  )
                                  .map(([k, v]) => (
                                    <option key={k} value={k}>
                                      {v}
                                    </option>
                                  ))}
                              </select>
                              <input
                                required
                                name="reason"
                                maxLength={300}
                                className="min-w-0 rounded border p-2"
                                placeholder={t("更正原因", "Reason")}
                              />
                              <button>
                                {t("提交更正", "Request correction")}
                              </button>
                            </form>
                          </details>
                        )}
                    {x.note && x.detail && slot.assigned && (
                      <Discussion zh={zh} id={x.detail} />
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
        if (e.target === e.currentTarget && e.currentTarget.open) show(1);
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
                <Discussion zh={zh} id={x.id} />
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
