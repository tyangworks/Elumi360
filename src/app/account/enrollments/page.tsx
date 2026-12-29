import { describeRules, canCancel } from "@/modules/learning/rules";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getFamilyEnrollments } from "@/modules/enrollments/server";
import { EnrollmentActions } from "@/modules/enrollments/components/enrollment-actions";
import { formatMoney } from "@/modules/payments/commission";
import { InboxError } from "@/modules/inquiries/components/inbox-feedback";

export default async function FamilyEnrollmentsPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Fenrollments");

  const [{ locale }, { enrollments, error }] = await Promise.all([
    getRequestMessages(),
    getFamilyEnrollments(),
  ]);
  const isZh = locale === "zh";
  const labels = {
    confirmed: isZh ? "报名已确认" : "Confirmed",
    pending_payment: isZh ? "待支付" : "Pending payment",
    waitlisted: isZh ? "候补中" : "Waitlisted",
    cancelled: isZh ? "报名已取消" : "Cancelled",
    refunded: isZh ? "退款记录" : "Refund recorded",
  };

  const requestTime = new Date().getTime();
  return (
    <section className="space-y-6">
      <div className="dashboard-card space-y-1 p-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {isZh ? "我的报名与订单" : "My Enrollments"}
        </h1>
        <Link href="/account/family#students" className="text-accent underline">
          {isZh
            ? "孩子课表、签到、请假与补课"
            : "Child schedules, attendance, leave and makeup"}
        </Link>
        <p className="text-muted text-sm">
          {isZh
            ? "请核对每笔订单的金额、币种和报名状态。"
            : "Check the amount, currency and enrollment status for each order."}
        </p>
      </div>

      {error ? (
        <InboxError locale={locale} />
      ) : enrollments.length === 0 ? (
        <div className="border-border bg-surface rounded-xl border p-6 text-sm">
          <p className="text-muted">
            {isZh ? "您还没有报名记录。" : "You have no enrollments yet."}
          </p>
          <Link
            className="text-accent mt-3 inline-block underline"
            href="/discover"
          >
            {isZh ? "去发现课程 →" : "Discover programs →"}
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {enrollments.map((item) => {
            const ended =
              item.occurrence_status === "completed" ||
              (!!item.ends_at &&
                new Date(item.ends_at).getTime() <= requestTime);
            const cancelled = item.occurrence_status === "cancelled";
            return (
              <li
                id={`order-${item.id}`}
                key={item.id}
                className="border-border bg-surface space-y-3 rounded-xl border p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {isZh
                        ? (item.program_title_zh ??
                          item.program_title_en ??
                          "课程报名")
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
                      {cancelled
                        ? isZh
                          ? "场次已取消"
                          : "Session cancelled"
                        : labels[item.status]}
                    </span>
                    <p className="mt-2 font-semibold">
                      {item.subtotal_cents === 0
                        ? isZh
                          ? "免费"
                          : "Free"
                        : formatMoney(
                            item.subtotal_cents,
                            item.currency,
                            locale,
                          )}
                    </p>
                  </div>
                </div>
                {item.place ? (
                  <p>{item.place}</p>
                ) : !ended && !cancelled && item.status === "confirmed" ? (
                  <p>
                    {isZh
                      ? "请向机构确认上课地点或线上参与方式。"
                      : "Check with the provider for the location or online access details."}
                  </p>
                ) : null}
                {ended && !cancelled ? (
                  <p>{isZh ? "场次已结束" : "Session ended"}</p>
                ) : null}
                {item.provider_slug ? (
                  <div className="flex flex-wrap gap-4 text-sm">
                    <Link
                      className="text-accent underline"
                      href={`/providers/${item.provider_slug}#provider-inquiry`}
                    >
                      {isZh ? "咨询机构" : "Contact provider"}
                    </Link>
                    {ended && !cancelled && item.status === "confirmed" ? (
                      <Link
                        className="text-accent underline"
                        href={`/providers/${item.provider_slug}#provider-reviews`}
                      >
                        {isZh ? "课后评价" : "Review provider"}
                      </Link>
                    ) : null}
                  </div>
                ) : null}
                {item.booking_rules && item.status === "confirmed" && (
                  <p className="text-muted text-sm">
                    {describeRules(item.booking_rules, isZh)}
                  </p>
                )}
                {item.status === "confirmed" &&
                !canCancel(item.booking_rules, item.starts_at, requestTime) &&
                !ended &&
                !cancelled ? (
                  <p>
                    {isZh
                      ? "已不能自行取消，请联系机构。"
                      : "Cancellation closed. Contact the provider."}
                  </p>
                ) : item.occurrence_status === "scheduled" &&
                  !!item.ends_at &&
                  !ended &&
                  !cancelled &&
                  !(item.status === "confirmed" && item.subtotal_cents > 0) ? (
                  <EnrollmentActions
                    enrollmentId={item.id}
                    status={item.status}
                    locale={locale}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
