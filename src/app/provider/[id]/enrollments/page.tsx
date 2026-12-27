import { InboxError } from "@/modules/inquiries/components/inbox-feedback";
import { redirect } from "next/navigation";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getManageableProviders } from "@/modules/providers/portal-server";
import { getProviderEnrollments } from "@/modules/enrollments/server";
import { EnrollmentActions } from "@/modules/enrollments/components/enrollment-actions";
import { formatMoney } from "@/modules/payments/commission";

export default async function ProviderEnrollmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string; slot?: string }>;
}) {
  const claims = await requireVerifiedAuthClaims();
  const { id } = await params;
  if (!claims)
    redirect(`/provider/sign-in?next=%2Fprovider%2F${id}%2Fenrollments`);

  const [{ locale, messages }, portfolio, { enrollments, error }] =
    await Promise.all([
      getRequestMessages(),
      getManageableProviders(),
      getProviderEnrollments(id),
    ]);
  const provider = portfolio.providers.find((p) => p.id === id);
  if (!provider) redirect("/provider?provider=all");
  const isZh = locale === "zh";

  const { status, slot } = await searchParams;
  const labels = {
    confirmed: isZh ? "已确认" : "Confirmed",
    waitlisted: isZh ? "候补中" : "Waitlisted",
    cancelled: isZh ? "已取消" : "Cancelled",
    pending_payment: isZh ? "待支付" : "Pending payment",
    refunded: isZh ? "退款记录" : "Refund recorded",
  };
  const sessionName = (item: (typeof enrollments)[number]) =>
    [
      isZh
        ? (item.session_title_zh ?? item.session_title_en)
        : item.session_title_en,
      item.starts_at && item.timezone
        ? new Intl.DateTimeFormat(isZh ? "zh-CN" : "en-CA", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: item.timezone,
          }).format(new Date(item.starts_at)) +
          " " +
          item.timezone
        : null,
      item.place,
    ]
      .filter(Boolean)
      .join(" · ");
  const slots = new Map(
    enrollments.map((item) => [
      item.occurrence_id,
      sessionName(item) || item.occurrence_id.slice(0, 8),
    ]),
  );
  const selectedSlot = slot && slots.has(slot) ? slot : "";
  const selectedStatus = status && Object.hasOwn(labels, status) ? status : "";
  const shown = enrollments.filter(
    (item) =>
      (!selectedSlot || item.occurrence_id === selectedSlot) &&
      (!selectedStatus || item.status === selectedStatus),
  );
  const requestTime = new Date().getTime();
  return (
    <ProviderShell
      locale={locale}
      messages={messages}
      provider={provider}
      providers={portfolio.providers}
    >
      <section className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">
            {isZh ? "报名名单与订单" : "Enrollments & Roster"}
          </h1>
          <p className="text-muted text-sm">
            {isZh
              ? "查看家长报名、候补状态及每笔订单的平台佣金与机构实收金额。"
              : "Track family enrollments, waitlists, platform fees, and provider payouts."}
          </p>
        </div>

        {!error && enrollments.length > 0 ? (
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="grid max-w-full min-w-0 gap-1">
              {isZh ? "场次" : "Class date"}
              <select
                name="slot"
                defaultValue={selectedSlot}
                className="min-w-0 rounded-lg border p-2"
              >
                <option value="">
                  {isZh ? "全部场次" : "All class dates"}
                </option>
                {Array.from(slots, ([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              {isZh ? "报名状态" : "Enrollment status"}
              <select
                name="status"
                defaultValue={selectedStatus}
                className="rounded-lg border p-2"
              >
                <option value="">{isZh ? "全部状态" : "All statuses"}</option>
                {Object.entries(labels).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <button className="rounded-lg border px-4 py-2" type="submit">
              {isZh ? "筛选" : "Filter"}
            </button>
            <p className="text-muted self-center text-sm">
              {isZh ? "符合条件的记录" : "Matching records"} · {shown.length}
            </p>
          </form>
        ) : null}
        {error ? (
          <InboxError locale={locale} />
        ) : enrollments.length === 0 ? (
          <p className="border-border bg-surface text-muted rounded-xl border p-6 text-sm">
            {isZh ? "暂无报名记录。" : "No enrollments yet."}
          </p>
        ) : (
          <ul className="space-y-3">
            {shown.map((item) => (
              <li
                key={item.id}
                className="border-border bg-surface space-y-3 rounded-xl border p-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {isZh
                        ? (item.program_title_zh ??
                          item.program_title_en ??
                          "课程")
                        : (item.program_title_en ?? "Program")}
                      {` ×${item.quantity}`}
                    </p>
                    <p className="text-muted text-sm">{sessionName(item)}</p>
                    <p className="text-muted text-xs">
                      {isZh ? "报名编号" : "Booking reference"} ·{" "}
                      {item.id.slice(0, 8)}
                    </p>
                    {item.occurrence_status === "cancelled" ? (
                      <p>{isZh ? "场次已取消" : "Class cancelled"}</p>
                    ) : null}
                    {item.child_name ? (
                      <p className="text-muted text-xs">
                        {isZh
                          ? `学员：${item.child_name}`
                          : `Child: ${item.child_name}`}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <span className="bg-surface-muted rounded-full px-2.5 py-1 text-xs font-semibold">
                      {labels[item.status]}
                    </span>
                    <p className="mt-1 font-semibold">
                      {formatMoney(item.subtotal_cents, item.currency, locale)}
                    </p>
                    <p className="text-muted text-xs">
                      {isZh ? "实收" : "Payout"}:{" "}
                      {formatMoney(
                        item.provider_payout_cents,
                        item.currency,
                        locale,
                      )}{" "}
                      · {isZh ? "佣金" : "Fee"}:{" "}
                      {formatMoney(
                        item.platform_fee_cents,
                        item.currency,
                        locale,
                      )}
                    </p>
                  </div>
                </div>
                {item.ends_at &&
                new Date(item.ends_at).getTime() > requestTime &&
                item.occurrence_status === "scheduled" &&
                !(item.status === "confirmed" && item.subtotal_cents > 0) ? (
                  <EnrollmentActions
                    enrollmentId={item.id}
                    status={item.status}
                    locale={locale}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </ProviderShell>
  );
}
