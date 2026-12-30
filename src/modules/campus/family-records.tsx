import { Guardians, Reserve, Timeline } from "./sharing";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ClaimForm } from "./claim-form";
const s = z.string(),
  n = z.number(),
  group = { campus: s, class: s, zh: s.nullable() },
  event = { ...group, at: s };
const schema = z.array(
  z.object({
    ...group,
    id: s,
    child: s,
    provider: s,
    code: s,
    program: s,
    programZh: s.nullable(),
    balance: n,
    held: n,
    options: z.array(z.object({ slot: s, at: s })),
    lessons: z.array(z.object({ ...event, mark: s, cost: n })),
    changes: z.array(z.object({ ...event, kind: s, delta: n })),
  }),
);
const labels: Record<string, string> = {
  present: "出席",
  late: "迟到",
  absent: "缺席",
  unmarked: "待点名",
  cancelled: "取消",
  join: "加报",
  import: "导入",
  transfer: "转班",
  assign: "分班",
  renew: "续课",
};
export async function FamilyRecords({
  kids,
  zh,
}: {
  kids: { id: string; name: string }[];
  zh: boolean;
}) {
  const db = await createSupabaseServerClient();
  const [{ data }, members, online] = await Promise.all([
    db.rpc("family_registrations"),
    db.rpc("guardians"),
    db.rpc("family_learning"),
  ]);
  const rows = schema.safeParse(data);
  const t = (a: string, b: string) => (zh ? a : b);
  const title = (r: { class: string; zh: string | null; campus: string }) =>
    r.campus + " · " + ((zh && r.zh) || r.class);
  const date = (at: string) =>
    new Date(at).toLocaleString(zh ? "zh-CN" : "en-CA", {
      timeZone: "America/Toronto",
      dateStyle: "medium",
      timeStyle: "short",
    });
  return (
    <>
      <Guardians kids={kids} zh={zh} data={members.data} />
      <Timeline online={online.data} zh={zh} />
      <section id="claims" className="space-y-4 rounded-xl border p-4">
        <h2 className="text-lg font-bold">
          {t("机构学员认领与课时", "Provider records and credits")}
        </h2>
        <p>
          {t(
            "使用受邀邮箱登录并完成验证。请向机构索取认领码，核对学号后确认。",
            "Sign in with your verified invited email. Ask the provider for the code and check the student ID.",
          )}
        </p>
        <ClaimForm kids={kids} zh={zh} />
        {!rows.success ? (
          <p role="alert">
            {t("暂时无法读取机构记录", "Provider records unavailable")}
          </p>
        ) : (
          rows.data.map((r) => (
            <article key={r.id} className="space-y-2 border-t pt-3">
              <h3 className="font-bold">
                {r.child} · {r.provider} · {r.code}
              </h3>
              <p>
                {(zh && r.programZh) || r.program} · {title(r)}
              </p>
              <p>
                {t("剩余", "Remaining")} {r.balance} · {t("已约", "Reserved")}{" "}
                {r.held} · {t("可约", "Available")} {r.balance - r.held}
              </p>
              {r.options.map((o) => (
                <Reserve
                  key={o.slot}
                  student={r.id}
                  slot={o.slot}
                  at={o.at}
                  zh={zh}
                />
              ))}
              <details>
                <summary className="cursor-pointer text-teal-800">
                  {t(
                    "点名与课时记录（多伦多时间）",
                    "Attendance and credits (Toronto time)",
                  )}
                </summary>
                {[
                  ...r.lessons.map((x) => ({
                    ...x,
                    kind: x.mark,
                    delta: -x.cost,
                  })),
                  ...r.changes,
                ]
                  .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
                  .map((x, i) => (
                    <p key={i} className="py-1 text-sm">
                      {date(x.at)} · {title(x)} ·{" "}
                      {zh ? labels[x.kind] || x.kind : x.kind}{" "}
                      {x.delta > 0 ? "+" : ""}
                      {x.delta}
                    </p>
                  ))}
              </details>
            </article>
          ))
        )}
      </section>
    </>
  );
}
