import { z } from "zod";
import { PackControls, RulesEditor } from "./controls";
import { labels, rulesSchema } from "./rules";
const wallet = z.object({
  id: z.uuid().nullable(),
  child: z.string(),
  course: z.string(),
  zh: z.string().nullable(),
  provider: z.string(),
  kind: z.string(),
  units: z.number().nullable(),
  used: z.number(),
  booked: z.number(),
  expires: z.string().nullable(),
  expired: z.boolean(),
  frozen: z.string().nullable(),
  token: z.uuid().nullable(),
  history: z.array(
    z.object({
      kind: z.string(),
      units: z.number(),
      at: z.string(),
      expires: z.string().nullable(),
    }),
  ),
});
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { kinds, type Kind } from "../programs/offer";
export async function Balances({
  provider,
  locale,
}: {
  provider?: string;
  locale: string;
}) {
  const db = await createSupabaseServerClient();
  const zh = locale === "zh";
  const [packs, settings] = await Promise.all([
    db.rpc("pack_overview", { p_org: provider }),
    provider ? db.rpc("booking_settings", { p_org: provider }) : null,
  ]);
  const parsed = wallet.array().safeParse(packs.data);
  const r = rulesSchema.safeParse(settings?.data);
  const editor =
    provider && r.success ? (
      <RulesEditor provider={provider} r={r.data} zh={zh} />
    ) : null;
  const date = (stamp: string) =>
    new Date(stamp).toLocaleString(zh ? "zh-CN" : "en-CA", {
      timeZone: "America/Toronto",
      dateStyle: "medium",
      timeStyle: "short",
    }) + " ET";
  const data = parsed.data,
    error = packs.error || !parsed.success || settings?.error;
  if (error)
    return (
      <p role="alert">
        {zh ? "课时加载失败，请刷新" : "Unable to load lesson balances."}
      </p>
    );
  if (!data?.length) return editor;
  return (
    <>
      {editor}
      <section className="space-y-3" id="balances">
        <h2 className="text-xl font-semibold">
          {zh ? (provider ? "学员课时" : "我的课时") : "Lesson balances"}
        </h2>
        <p className="text-muted text-sm">
          {zh
            ? "出席或迟到计 1 课时。预约占用可约课时，缺席按报名时的规则处理。签到更正会同步更新。"
            : "Present or late uses one lesson. Reservations hold credits. Absences follow the booking rules. Corrections update balances."}
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((x, i) => (
            <article
              key={i}
              id={x.id ? "pack-" + x.id : undefined}
              data-balance={x.child}
              className="dashboard-card space-y-2 p-4"
            >
              <h3 className="font-semibold">
                {x.child} · {(zh && x.zh) || x.course}
              </h3>
              <p className="text-muted text-sm">
                {x.provider} · {kinds[x.kind as Kind]?.[zh ? 0 : 1]}{" "}
                {x.units != null ? "× " + x.units : ""}
              </p>
              <div className="flex flex-wrap gap-3 text-sm tabular-nums">
                <span>
                  {zh ? "已消耗" : "Used"} {x.used}
                </span>
                <span>
                  {zh ? "已预约" : "Reserved"} {x.booked}
                </span>
                {x.units != null && (
                  <>
                    <strong>
                      {zh ? "剩余" : "Remaining"} {x.units - x.used}
                    </strong>
                    <strong className="text-accent">
                      {zh ? "可再预约" : "Available"}{" "}
                      {x.frozen || x.expired ? 0 : x.units - x.used - x.booked}
                    </strong>
                  </>
                )}
              </div>
              {x.id && (
                <>
                  <p className="text-sm">
                    {x.frozen
                      ? zh
                        ? "已冻结 · 有效期暂停"
                        : "Frozen · Validity paused"
                      : x.expired
                        ? zh
                          ? "已到期"
                          : "Expired"
                        : zh
                          ? "生效中"
                          : "Active"}{" "}
                    ·{" "}
                    {x.expires
                      ? (x.frozen
                          ? zh
                            ? "冻结前到期时间 "
                            : "Original expiry "
                          : zh
                            ? "到期 "
                            : "Expires ") + date(x.expires)
                      : zh
                        ? "长期有效"
                        : "No expiry"}
                  </p>
                  {x.history.length > 0 && (
                    <details>
                      <summary className="cursor-pointer">
                        {zh ? "课时包变更记录" : "Pack history"}
                      </summary>
                      <ul>
                        {x.history.map((h, index) => (
                          <li className="my-2 text-sm" key={index}>
                            {date(h.at)} · {labels[h.kind]?.[zh ? 0 : 1]}{" "}
                            {h.units > 0 ? "+" + h.units : ""}
                            {h.expires ? " → " + date(h.expires) : ""}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {x.token && (
                    <PackControls
                      key={x.token}
                      id={x.id}
                      token={x.token}
                      expired={x.expired}
                      frozen={!!x.frozen}
                      limited={!!x.expires}
                      zh={zh}
                    />
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
