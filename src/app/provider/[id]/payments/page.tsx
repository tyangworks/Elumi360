import { redirect } from "next/navigation";
import { canSimulatePayments } from "@/modules/payments/adapter";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getManageableProviders } from "@/modules/providers/portal-server";
import {
  getProviderPaymentDashboard,
  getProviderCommissionBps,
} from "@/modules/enrollments/server";
import { ConnectOnboardingButton } from "@/modules/enrollments/components/enrollment-actions";
import {
  formatFeePercentage,
  formatMoney,
} from "@/modules/payments/commission";

export default async function ProviderPaymentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const claims = await requireVerifiedAuthClaims();
  const { id } = await params;
  if (!claims)
    redirect(`/provider/sign-in?next=%2Fprovider%2F${id}%2Fpayments`);

  const [{ locale, messages }, portfolio, dashboard] = await Promise.all([
    getRequestMessages(),
    getManageableProviders(),
    getProviderPaymentDashboard(id),
  ]);
  const provider = portfolio.providers.find((p) => p.id === id);
  if (!provider) redirect("/provider?provider=all");
  const isZh = locale === "zh";
  const feeBps = await getProviderCommissionBps(id);
  const allowMock = canSimulatePayments();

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
            {isZh
              ? "收款账户与佣金账单"
              : "Payments & Payouts (Stripe Connect)"}
          </h1>
          <p className="text-muted text-sm">
            {feeBps == null
              ? isZh
                ? "佣金费率待确认"
                : "Fee rate pending confirmation"
              : isZh
                ? `默认结算币种：CAD · 当前平台服务佣金：${formatFeePercentage(feeBps)}`
                : `Default currency: CAD · Platform service fee: ${formatFeePercentage(feeBps)}`}
          </p>
        </div>

        <div className="border-border bg-surface space-y-3 rounded-xl border p-5">
          <h2 className="font-semibold">
            {isZh ? "Stripe Connect 收款状态" : "Connect Account Status"}
          </h2>
          {dashboard.account?.onboarding_status === "active" &&
          dashboard.account.charges_enabled &&
          dashboard.account.payouts_enabled &&
          dashboard.account.stripe_connect_account_id ? (
            <p className="text-success text-sm font-semibold">
              {dashboard.account.stripe_connect_account_id.startsWith(
                "acct_mock_",
              )
                ? isZh
                  ? "✓ 已开通收款与分账（模拟模式）"
                  : "✓ Active for charges and payouts (Mock mode)"
                : isZh
                  ? "账户记录显示收款和提现已开通"
                  : "Charges and payouts enabled on file"}
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-muted text-sm">
                {isZh
                  ? "尚未完成收款账户开通。"
                  : "Stripe Connect onboarding is not yet active."}
              </p>
              {allowMock && !dashboard.account?.stripe_connect_account_id ? (
                <ConnectOnboardingButton providerId={id} locale={locale} />
              ) : null}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="border-border bg-surface rounded-xl border p-4">
            <p className="text-muted text-xs">
              {isZh ? "总交易额" : "Gross Volume"}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {formatMoney(
                dashboard.summary.grossCents,
                dashboard.summary.currency,
                locale,
              )}
            </p>
          </div>
          <div className="border-border bg-surface rounded-xl border p-4">
            <p className="text-muted text-xs">
              {isZh ? "平台佣金" : "Platform Fees"}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {formatMoney(
                dashboard.summary.platformFeeCents,
                dashboard.summary.currency,
                locale,
              )}
            </p>
          </div>
          <div className="border-border bg-surface rounded-xl border p-4">
            <p className="text-muted text-xs">
              {isZh ? "机构净收入" : "Provider Payout"}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {formatMoney(
                dashboard.summary.providerPayoutCents,
                dashboard.summary.currency,
                locale,
              )}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold">
            {isZh ? "交易流水" : "Payment Ledger"}
          </h2>
          {dashboard.records.length === 0 ? (
            <p className="text-muted text-sm">
              {isZh ? "暂无交易记录。" : "No payment records yet."}
            </p>
          ) : (
            <ul className="space-y-2">
              {dashboard.records.map((rec) => (
                <li
                  key={rec.id}
                  className="border-border bg-surface flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                >
                  <span>
                    {rec.kind} · {rec.status} · {rec.payment_mode}
                  </span>
                  <span className="font-semibold">
                    {formatMoney(rec.amount_cents, rec.currency, locale)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </ProviderShell>
  );
}
