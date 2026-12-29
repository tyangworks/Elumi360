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
  const { data, error } = await db.rpc("course_balances", {
    p_provider: provider,
  });
  const zh = locale === "zh";
  if (error)
    return (
      <p role="alert">
        {zh ? "课时加载失败，请刷新" : "Unable to load lesson balances."}
      </p>
    );
  if (!data?.length) return null;
  return (
    <section className="space-y-3" id="balances">
      <h2 className="text-xl font-semibold">
        {zh ? (provider ? "学员课时" : "我的课时") : "Lesson balances"}
      </h2>
      <p className="text-muted text-sm">
        {zh
          ? "出席或迟到计 1 课时。预约占用可约课时，缺席不扣课时。签到更正会同步更新。"
          : "Present or late uses one lesson. Reservations hold credits. Absence uses none. Corrections update balances."}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {data.map((x, i) => (
          <article
            key={i}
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
                    {x.units - x.used - x.booked}
                  </strong>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
