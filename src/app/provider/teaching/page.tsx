import { VisitingRoll } from "@/modules/campus/visiting-roll";
import { TeachingBoard } from "@/modules/teaching/board";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getRequestMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";

export default async function TeachingPage() {
  if (!(await requireVerifiedAuthClaims()))
    redirect("/provider/sign-in?next=%2Fprovider%2Fteaching");
  const { locale, messages } = await getRequestMessages();
  const { data, error } = await (
    await createSupabaseServerClient()
  ).rpc("my_teaching_schedule");
  const t = (en: string, zh: string, fr: string) =>
    locale === "zh" ? zh : locale === "fr" ? fr : en;
  return (
    <main className="mx-auto max-w-4xl space-y-5 p-5">
      <Link className="text-accent underline" href="/provider">
        ← {messages.providerPortal}
      </Link>
      <h1 className="text-3xl font-bold">
        {t("My teaching schedule", "我的授课安排", "Mes séances")}
      </h1>
      <Link
        href="/account/notifications"
        className="text-accent inline-block text-sm underline"
      >
        {t("Assignment notifications", "授课与请假通知", "Notifications")}
      </Link>
      <Link href="/provider/campus" className="block underline">
        {t("Campus rosters & reports", "校区学员与报表", "Listes du campus")}
      </Link>
      <VisitingRoll zh={locale === "zh"} />
      <TeachingBoard locale={locale} />
      <h2 className="text-2xl font-bold">
        {t("Campus schedule", "校区课表", "Calendrier des lieux")}
      </h2>
      <p>
        {t(
          "Upcoming published classes at your authorized campuses. Times are local to each class.",
          "仅展示获授权校区即将上课的已发布课次，按课程当地时间显示。",
          "Cours publiés à venir dans les lieux autorisés, en heure locale.",
        )}
      </p>
      {error ? (
        <p role="alert">{messages.providerPortalLoadError}</p>
      ) : !data?.length ? (
        <p>
          {t(
            "No active campus access.",
            "暂无有效校区权限。",
            "Aucun accès actif.",
          )}
        </p>
      ) : (
        data.map((x, i) => {
          const format = (date: string) =>
            new Date(date).toLocaleString(locale, {
              timeZone: x.timezone || "UTC",
              dateStyle: "medium",
              timeStyle: "short",
            });
          return (
            <article key={i} className="dashboard-card space-y-2 p-5">
              <h2 className="text-lg font-semibold">
                {x.provider_name} · {x.campus}
              </h2>
              {x.starts_at ? (
                <>
                  <p>
                    {(locale === "zh" && x.course_zh) || x.course} ·{" "}
                    {(locale === "zh" && x.class_zh) || x.class_name}
                  </p>
                  <p>
                    {format(x.starts_at)} – {format(x.ends_at)} · {x.timezone} ·{" "}
                    {x.lesson_status}
                  </p>
                </>
              ) : (
                <p>
                  {t(
                    "No upcoming classes",
                    "暂无待上课次",
                    "Aucun cours à venir",
                  )}
                </p>
              )}
            </article>
          );
        })
      )}
    </main>
  );
}
