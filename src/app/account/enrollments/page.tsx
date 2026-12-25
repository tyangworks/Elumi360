import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getFamilyEnrollments } from "@/modules/enrollments/server";
import { EnrollmentActions } from "@/modules/enrollments/components/enrollment-actions";
import { formatMoney } from "@/modules/payments/commission";

export default async function FamilyEnrollmentsPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Fenrollments");

  const [{ locale }, { enrollments }] = await Promise.all([
    getRequestMessages(),
    getFamilyEnrollments(),
  ]);
  const isZh = locale === "zh";

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6">
      <div className="space-y-2">
        <Link className="text-muted text-sm underline" href="/account">
          ← {isZh ? "返回账户" : "Back to Account"}
        </Link>
        <h1 className="text-3xl font-bold">
          {isZh ? "我的报名与订单" : "My Enrollments"}
        </h1>
        <p className="text-muted text-sm">
          {isZh
            ? "默认以加元 (CAD) 结算。待支付订单可一键完成模拟支付以确认名额。"
            : "Settled in CAD by default. Pending orders can be confirmed using mock Stripe Connect checkout."}
        </p>
      </div>

      {enrollments.length === 0 ? (
        <div className="border-border bg-surface rounded-xl border p-6 text-sm">
          <p className="text-muted">
            {isZh ? "您还没有报名记录。" : "You have no enrollments yet."}
          </p>
          <Link className="text-accent mt-3 inline-block underline" href="/discover">
            {isZh ? "去发现课程 →" : "Discover programs →"}
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {enrollments.map((item) => (
            <li
              key={item.id}
              className="border-border bg-surface space-y-3 rounded-xl border p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    {isZh
                      ? (item.program_title_zh ?? item.program_title_en ?? "课程报名")
                      : (item.program_title_en ?? "Program Enrollment")}
                  </h2>
                  <p className="text-muted text-sm">
                    {item.provider_name ?? ""}
                    {item.child_name ? ` · ${item.child_name}` : ""}
                    {` · ×${item.quantity}`}
                  </p>
                  {item.starts_at ? (
                    <p className="text-muted text-xs">
                      {new Intl.DateTimeFormat(isZh ? "zh-CN" : "en-CA", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: item.timezone ?? "America/Toronto",
                      }).format(new Date(item.starts_at))}{" "}
                      ({item.timezone ?? "America/Toronto"})
                    </p>
                  ) : null}
                </div>
                <div className="text-right">
                  <span className="bg-surface-muted inline-block rounded-full px-3 py-1 text-xs font-semibold">
                    {item.status}
                  </span>
                  <p className="mt-2 font-semibold">
                    {item.subtotal_cents === 0
                      ? isZh
                        ? "免费"
                        : "Free"
                      : formatMoney(item.subtotal_cents, item.currency, locale)}
                  </p>
                </div>
              </div>
              <EnrollmentActions
                enrollmentId={item.id}
                status={item.status}
                locale={locale}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
