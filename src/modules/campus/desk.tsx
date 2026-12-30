"use client";
import { RegistrationTools } from "./registration-tools";
import { Controls, Closures } from "./controls";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  download,
  parse,
  type Campus,
  type Filter,
  type Result,
  type ImportRow,
} from "./model";
import { allocate, change, readPage } from "./actions";
import type { Json } from "@/types/database.types";
const box = "dashboard-card min-w-0 space-y-3 p-4";
const input = "min-h-11 max-w-full rounded-lg border bg-transparent px-3";
const btn = input + " font-semibold disabled:opacity-50";
export function Desk({
  camps,
  site,
  f,
  data,
  page,
  zh,
}: {
  camps: Campus[];
  site: Campus;
  f: Filter;
  data: Result | null;
  page: number;
  zh: boolean;
}) {
  const t = (a: string, b: string) => (zh ? a : b);
  const router = useRouter(),
    [busy, start] = useTransition(),
    [msg, say] = useState(""),
    [rows, preview] = useState<ImportRow[]>([]);
  const [picked, choose] = useState<string[]>([]);
  const targets = camps
    .filter((c) => c.org === site.org && (c.id === site.id || site.owner))
    .flatMap((c) =>
      c.classes
        .filter((g) => c.id !== site.id || g.id !== f.p_class)
        .map((g) => ({
          id: c.id + "/" + g.id,
          title: c.name + " · " + (zh ? g.zh : g.en),
        })),
    );
  const group = site.classes.find((g) => g.id === f.p_class);
  const selected = data?.slots.find((s) => s.id === f.p_slot);
  const title = group ? (zh ? group.zh : group.en) : "";
  const go = (overrides: Record<string, string>, reset = false) => {
    const values = new URLSearchParams({
      ...(reset
        ? {}
        : {
            group: f.p_class,
            search: f.p_query,
            source: f.p_online ? "online" : "local",
            slot: f.p_slot,
            month: data?.month ?? "",
          }),
      site: site.id,
      ...overrides,
    });
    router.push("/provider/campus?" + values.toString());
  };
  const messages: Record<string, string> = {
    ok: t("已保存", "Saved"),
    invalid: t(
      "操作失败，请检查班级、时间、余额和输入后重试。",
      "Check the class, date, balance and inputs.",
    ),
    duplicate: t(
      "学号已存在，整批未导入。",
      "Existing code. Nothing imported.",
    ),
    denied: t("请刷新并检查管理权限。", "Refresh and check access."),
    stale: t("记录已变化，请刷新。", "Record changed. Refresh."),
    low: t(
      "有学员的可约余额不足，请先续包。",
      "Insufficient available credits. Renew first.",
    ),
    overlap: t(
      "班级、教师或学员时间冲突。",
      "Class, teacher or student overlap.",
    ),
  };
  function save(action: string, body: Json) {
    say("");
    start(async () => {
      try {
        const code = await change(site.id, f.p_class || site.id, action, body);
        say(messages[code]);
        if (code === "ok") {
          preview([]);
          router.refresh();
        }
      } catch {
        say(messages.invalid);
      }
    });
  }
  function exportRows() {
    say("");
    start(async () => {
      try {
        if (!data) return;
        const results: Result["rows"] = [];
        for (let i = 1; i <= Math.ceil(data.total / 500); i++) {
          const batch = await readPage(f, i, true);
          if (!batch || batch.total !== data.total) throw Error();
          results.push(...batch.rows);
        }
        if (
          results.length !== data.total ||
          new Set(results.map((r) => r.id)).size !== data.total
        )
          throw Error();
        download("roster-" + data.month, [
          [
            t("校区", "Campus"),
            t("班级", "Class"),
            t("来源", "Source"),
            t("学号", "Code"),
            t("姓名", "Name"),
            t("剩余", "Balance"),
            t("已约", "Reserved"),
            t("课次", "Lesson"),
            t("签到", "Attendance"),
          ],
          ...results.map((r) => [
            site.name,
            title,
            f.p_online ? "online" : "import",
            r.code,
            r.name,
            r.balance ?? "",
            f.p_online ? "" : r.held,
            selected?.time ?? "",
            r.mark ?? "",
          ]),
        ]);
        say(t("已导出 ", "Exported ") + results.length);
      } catch {
        say(
          t(
            "名册有变动或读取失败，请刷新重试。",
            "Roster changed or could not be read. Refresh.",
          ),
        );
      }
    });
  }
  return (
    <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
      <div className="bg-surface sticky top-0 z-10 text-sm" role="status">
        {busy ? t("处理中…", "Working…") : msg}
      </div>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className={box}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="min-w-0">
              {t("校区", "Campus")}
              <select
                className={input + " block w-full"}
                name="site"
                value={site.id}
                onChange={(e) => go({ site: e.target.value }, true)}
              >
                {camps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.provider} · {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              {t("班级", "Class")}
              <select
                className={input + " block w-full"}
                name="group"
                value={f.p_class}
                onChange={(e) => go({ group: e.target.value }, true)}
              >
                {site.classes.map((g) => (
                  <option key={g.id} value={g.id}>
                    {zh ? g.zh : g.en}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {site.owner && (
            <details>
              <summary className="cursor-pointer font-semibold">
                {t("校区负责人管理", "Campus managers")}
              </summary>
              <p>
                {t(
                  "仅授权当前校区已接受邀请的人员。可查看和导出本校区学员并管理导入名册、排课、消课和续包。撤销此权限不改变其他已有角色。",
                  "Delegate this campus to accepted campus invitees. Managers can export rosters and manage imported students, scheduling, attendance and renewals. Other roles are unchanged.",
                )}
              </p>
              {!site.team.length && (
                <a
                  className="underline"
                  href={"/provider/" + site.org + "/team"}
                >
                  {t("邀请校区人员", "Invite campus personnel")}
                </a>
              )}
              {site.team.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  {m.name}
                  <button
                    className={btn}
                    onClick={() => {
                      if (
                        confirm(
                          site.name +
                            " · " +
                            m.name +
                            " · " +
                            (m.lead
                              ? t("撤销权限？", "Revoke?")
                              : t(
                                  "授予校区负责人权限？",
                                  "Grant campus access?",
                                )),
                        )
                      )
                        save(m.lead ? "revoke" : "grant", { id: m.id });
                    }}
                  >
                    {m.lead
                      ? t("撤销管理权限", "Revoke manager")
                      : t("设为校区负责人", "Grant manager")}
                  </button>
                </div>
              ))}
            </details>
          )}
        </div>
        {!group ? (
          <p>
            {t(
              "请先为此校区发布班级。",
              "Publish a class at this campus first.",
            )}
          </p>
        ) : !data ? (
          <p role="alert">
            {t("无法读取名册。", "Unable to load roster.")}
            <button className={btn} onClick={() => go({}, true)}>
              {t("重置筛选", "Reset filters")}
            </button>
          </p>
        ) : (
          <>
            <div className={box}>
              <h2 className="font-bold">
                {t("班级月报", "Class report")} · {data.month}
              </h2>
              <label>
                {t("月份", "Month")}{" "}
                <input
                  type="month"
                  className={input}
                  value={data.month}
                  onChange={(e) => {
                    if (e.target.value) go({ month: e.target.value, slot: "" });
                  }}
                />
              </label>
              <p>
                {t("机构名册", "Imported students")} {data.enrolled} ·{" "}
                {t("出席人次", "Visits")} {data.attendance} ·{" "}
                {t("已消课", "Credits used")} {data.used} ·{" "}
                {t("续包课时", "Renewed credits")} {data.renewed} ·{" "}
                {t("平台报名出席人次", "Online visits")} {data.onlineVisits}
              </p>
              <button
                className={btn}
                onClick={() =>
                  download("report-" + data.month, [
                    [
                      t("月份", "Month"),
                      t("校区", "Campus"),
                      t("班级", "Class"),
                      t("当前导入人数", "Imported now"),
                      t("导入学员出席", "Imported visits"),
                      t("消课", "Used"),
                      t("续包课时", "Renewed"),
                      t("线上出席", "Online visits"),
                    ],
                    [
                      data.month,
                      site.name,
                      title,
                      data.enrolled,
                      data.attendance,
                      data.used,
                      data.renewed,
                      data.onlineVisits,
                    ],
                  ])
                }
              >
                {t("导出经营报表", "Export class report")}
              </button>
            </div>
            <div className="flex flex-wrap gap-3">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  aria-pressed={v === f.p_online}
                  className={
                    btn + " aria-pressed:bg-slate-800 aria-pressed:text-white"
                  }
                  onClick={() =>
                    go({ source: v ? "online" : "local", slot: "", search: "" })
                  }
                >
                  {v
                    ? t("平台报名（只读）", "Online enrollments")
                    : t("机构导入", "Imported roster")}
                </button>
              ))}
            </div>
            {!f.p_online && (
              <div className={box}>
                {site.owner && (
                  <Closures
                    key={site.id + f.p_class}
                    site={site.id}
                    group={f.p_class}
                    zh={zh}
                  />
                )}
                <details>
                  <summary className="cursor-pointer font-semibold">
                    {t("批量导入学员", "Import students")}
                  </summary>
                  <p>
                    {t(
                      "按当前校区和班级导入 UTF-8 CSV，每批最多 3000 行。机构内学号唯一，重复将整批拒绝。不会创建家长账号或订单。",
                      "UTF-8 CSV, up to 3,000 students for this class. Codes must be unique across the organization. No parent accounts or orders are created.",
                    )}
                  </p>
                  <button
                    className={btn}
                    onClick={() =>
                      download("students-template", [
                        zh
                          ? ["学号", "姓名", "剩余课时"]
                          : ["code", "name", "credits"],
                      ])
                    }
                  >
                    {t("下载模板", "Download template")}
                  </button>
                  <input
                    className="block max-w-full py-3"
                    type="file"
                    accept=".csv"
                    aria-label="CSV"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      preview([]);
                      say("");
                      if (!file) return;
                      start(async () => {
                        try {
                          if (file.size > 800000) throw Error("0");
                          preview(parse(await file.text()));
                        } catch (err) {
                          say(
                            err instanceof Error && Number(err.message) > 0
                              ? t(
                                  "请检查重复或无效行 ",
                                  "Duplicate or invalid row ",
                                ) + err.message
                              : t(
                                  "请使用模板，检查文件大小、列名和行数。",
                                  "Check template, file size and row count.",
                                ),
                          );
                        }
                      });
                    }}
                  />
                  {rows.length > 0 && (
                    <div>
                      <p>
                        {site.name} · {title} · {rows.length}
                      </p>
                      {rows.slice(0, 5).map((r) => (
                        <p key={r.code}>
                          {r.code} · {r.label} · {r.credits}
                        </p>
                      ))}
                      <button
                        className={btn}
                        onClick={() => save("import", rows)}
                      >
                        {t("确认导入", "Confirm import")}
                      </button>
                    </div>
                  )}
                </details>
                <details>
                  <summary className="cursor-pointer font-semibold">
                    {t("为本班导入学员排课", "Schedule imported class")}
                  </summary>
                  <p>
                    {t(
                      "默认全班排课，每人占 1 席和 1 课时。勾选家庭预约后仅预留座位，家长确认时才占课时。时间为多伦多当地时间。",
                      "By default, each learner reserves one seat and one credit. Optional booking holds only the seat until a guardian books. Toronto time.",
                    )}
                  </p>
                  <form
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      if (
                        confirm(
                          site.name +
                            " · " +
                            title +
                            " · " +
                            (fd.has("optional")
                              ? t("家庭自主预约", "Optional booking")
                              : t("全班排课", "Whole class")) +
                            " · " +
                            fd.get("start") +
                            " · " +
                            data.enrolled,
                        )
                      )
                        save(fd.has("optional") ? "offer" : "schedule", {
                          start: String(fd.get("start")),
                          minutes: Number(fd.get("minutes")),
                          capacity: String(fd.get("capacity") || ""),
                          grace: String(fd.get("grace") || "0"),
                        });
                    }}
                  >
                    <label>
                      {t("开始时间", "Start")}
                      <input
                        className={input + " block"}
                        type="datetime-local"
                        name="start"
                        required
                      />
                    </label>
                    <label>
                      {t("时长（分钟）", "Minutes")}
                      <input
                        className={input + " block"}
                        type="number"
                        min="1"
                        max="1440"
                        required
                        name="minutes"
                        defaultValue={60}
                      />
                    </label>
                    <label>
                      <input type="checkbox" name="optional" />
                      {t(
                        "开放家庭预约（满员可候补）",
                        "Optional family booking with waitlist",
                      )}
                    </label>
                    <label>
                      {t(
                        "预约名额（选填，默认全班）",
                        "Booking limit (default full class)",
                      )}
                      <input
                        className={input + " block"}
                        name="capacity"
                        type="number"
                        min={1}
                        max={data.enrolled}
                      />
                    </label>
                    <label>
                      {t(
                        "候补确认分钟（0 自动递补）",
                        "Waitlist minutes (0 automatic)",
                      )}
                      <input
                        type="number"
                        className={input + " block"}
                        min="0"
                        max="10080"
                        defaultValue="0"
                        name="grace"
                      />
                    </label>
                    <button className={btn} disabled={!data.enrolled}>
                      {t("确认排课", "Schedule class")}
                    </button>
                  </form>
                </details>
                <label>
                  {t("点名课次", "Attendance lesson")}{" "}
                  <select
                    className={input}
                    name="slot"
                    value={f.p_slot}
                    onChange={(e) => go({ slot: e.target.value, search: "" })}
                  >
                    <option value="">{t("查看全班", "All students")}</option>
                    {data.slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.time} ET
                      </option>
                    ))}
                  </select>
                </label>
                {selected && !selected.started && (
                  <p>
                    {t(
                      "开课后可签到。",
                      "Attendance opens at the scheduled start.",
                    )}
                  </p>
                )}
              </div>
            )}
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                go({
                  search: String(
                    new FormData(e.currentTarget).get("search"),
                  ).trim(),
                });
              }}
            >
              <input
                name="search"
                type="search"
                className={input}
                placeholder={t("姓名或学号", "Name or code")}
                aria-label={t("姓名或学号", "Name or code")}
                maxLength={100}
                defaultValue={f.p_query}
              />
              <button className={btn}>{t("搜索", "Search")}</button>
              <button
                type="button"
                className={btn}
                disabled={!data.total}
                onClick={exportRows}
              >
                {t("导出筛选名册", "Export filtered roster")}
              </button>
            </form>
            <div className="flex flex-wrap items-center gap-3">
              <button
                className={btn}
                disabled={page <= 1}
                onClick={() => go({ page: String(page - 1) })}
              >
                {t("上一页", "Previous")}
              </button>
              <span>
                {page} / {Math.max(1, Math.ceil(data.total / 25))} ·{" "}
                {data.total}
              </span>
              <button
                className={btn}
                disabled={page * 25 >= data.total}
                onClick={() => go({ page: String(page + 1) })}
              >
                {t("下一页", "Next")}
              </button>
            </div>
            {!data.rows.length && (
              <p>{t("当前筛选无学员", "No matching students")}</p>
            )}
            {!f.p_online && !f.p_slot && targets.length > 0 && (
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = String(
                    new FormData(e.currentTarget).get("destination"),
                  );
                  const [location, group] = value.split("/");
                  if (
                    !confirm(
                      (targets.find((x) => x.id === value)?.title ?? "") +
                        " · " +
                        picked.length,
                    )
                  )
                    return;
                  start(async () => {
                    const ok = await allocate(
                      site.id,
                      f.p_class,
                      location,
                      group,
                      picked,
                    ).catch(() => false);
                    say(
                      ok
                        ? messages.ok
                        : t(
                            "分班失败，整批保留。请检查权限、邀请和报班状态，已关联请使用单人转班。",
                            "Check access and enrollment. Use individual transfer for linked students. No changes made.",
                          ),
                    );
                    if (ok) {
                      choose([]);
                      router.refresh();
                    }
                  });
                }}
              >
                <button
                  type="button"
                  className={btn}
                  onClick={() =>
                    choose(picked.length ? [] : data.rows.map((r) => r.id))
                  }
                >
                  {picked.length
                    ? t("清空选择", "Clear selection")
                    : t("选择本页", "Select page")}
                </button>
                <select
                  className={input}
                  name="destination"
                  required
                  aria-label={t("目标班级", "Destination class")}
                  defaultValue=""
                >
                  <option value="">
                    {t("选择目标校区与班级", "Destination campus & class")}
                  </option>
                  {targets.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
                </select>
                <button className={btn} disabled={!picked.length}>
                  {t("批量分班", "Assign selected")} ({picked.length})
                </button>
                <p className="text-sm">
                  {t(
                    "仅限初次分班。已邀请、关联、加报、转班、排课或续包的学员请使用单人转班。",
                    "Initial allocation only. Use individual transfer after invitation, linking, additional enrollment, transfer, scheduling or renewal.",
                  )}
                </p>
              </form>
            )}
            {data.rows.map((r) => (
              <article key={r.id} className={box} data-code={r.code}>
                <h3 className="font-bold">
                  {!f.p_online && !f.p_slot && targets.length > 0 && (
                    <input
                      type="checkbox"
                      className="mr-2"
                      aria-label={r.code}
                      checked={picked.includes(r.id)}
                      onChange={(e) =>
                        choose(
                          e.target.checked
                            ? [...picked, r.id]
                            : picked.filter((id) => id !== r.id),
                        )
                      }
                    />
                  )}
                  {r.name} · {r.code}
                </h3>
                {!f.p_online && (
                  <>
                    <p>
                      {t("剩余", "Remaining")} {r.balance} ·{" "}
                      {t("已约", "Reserved")} {r.held}
                    </p>
                    <Controls
                      student={r.id}
                      code={r.code}
                      zh={zh}
                      owner={site.owner}
                    />
                    {site.owner && r.claimVersion && r.revision && (
                      <RegistrationTools r={r} t={t} targets={targets} />
                    )}
                    {selected && r.mark && (
                      <div className="flex flex-wrap gap-2">
                        {["unmarked", "present", "late", "absent"].map(
                          (mark, i) => (
                            <button
                              key={mark}
                              className={
                                btn +
                                " aria-pressed:bg-slate-800 aria-pressed:text-white"
                              }
                              disabled={!selected.started || mark === r.mark}
                              aria-pressed={mark === r.mark}
                              onClick={() =>
                                save("mark", {
                                  slot: selected.id,
                                  id: r.id,
                                  mark,
                                  revision: r.version,
                                })
                              }
                            >
                              {zh
                                ? ["未点名", "出席", "迟到", "缺席"][i]
                                : ["Unmarked", "Present", "Late", "Absent"][i]}
                            </button>
                          ),
                        )}
                      </div>
                    )}
                    <details>
                      <summary>
                        {t("手工续包（不收款）", "Manual renewal (no charge)")}
                      </summary>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const units = Number(
                            new FormData(e.currentTarget).get("units"),
                          );
                          if (confirm(r.name + " · +" + units))
                            save("renew", {
                              id: r.id,
                              revision: r.revision,
                              units,
                            });
                        }}
                      >
                        <input
                          className={input}
                          type="number"
                          required
                          min={1}
                          max={100000}
                          name="units"
                          aria-label={t("课时", "Credits")}
                        />
                        <button className={btn}>
                          {t("确认续包", "Confirm renewal")}
                        </button>
                      </form>
                    </details>
                  </>
                )}
              </article>
            ))}
          </>
        )}
      </fieldset>
    </div>
  );
}
