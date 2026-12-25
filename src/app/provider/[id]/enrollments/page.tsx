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
}: {
  params: Promise<{ id: string }>;
}) {
  const claims = await requireVerifiedAuthClaims();
  const { id } = await params;
  if (!claims) redirect(`/provider/sign-in?next=%2Fprovider%2F${id}%2Fenrollments`);

  const [{ locale, messages }, portfolio, { enrollments }] = await Promise.all([
    getRequestMessages(),
    getManageableProviders(),
    getProviderEnrollments(id),
  ]);
  const provider = portfolio.providers.find((p) => p.id === id);
  if (!provider) redirect("/provider?provider=all");
  const isZh = locale === "zh";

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

        {enrollments.length === 0 ? (
          <p className="border-border bg-surface text-muted rounded-xl border p-6 text-sm">
            {isZh ? "暂无报名记录。" : "No enrollments yet."}
          </p>
        ) : (
          <ul className="space-y-3">
            {enrollments.map((item) => (
              <li
                key={item.id}
                className="border-border bg-surface space-y-3 rounded-xl border p-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {isZh
                        ? (item.program_title_zh ?? item.program_title_en ?? "课程")
                        : (item.program_title_en ?? "Program")}
                      {` ×${item.quantity}`}
                    </p>
                    {item.child_name ? (
                      <p className="text-muted text-xs">
                        {isZh ? `学员：${item.child_name}` : `Child: ${item.child_name}`}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <span className="bg-surface-muted rounded-full px-2.5 py-1 text-xs font-semibold">
                      {item.status}
                    </span>
                    <p className="mt-1 font-semibold">
                      {formatMoney(item.subtotal_cents, item.currency, locale)}
                    </p>
                    <p className="text-muted text-xs">
                      {isZh ? "实收" : "Payout"}:{" "}
                      {formatMoney(item.provider_payout_cents, item.currency, locale)} ·{" "}
                      {isZh ? "佣金" : "Fee"}:{" "}
                      {formatMoney(item.platform_fee_cents, item.currency, locale)}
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
    </ProviderShell>
  );
}
