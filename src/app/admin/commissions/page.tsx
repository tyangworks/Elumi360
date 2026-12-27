import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getAdminProviderById } from "@/modules/admin/providers/server";
import { RuleEditor } from "@/modules/payments/rule-editor";
import { formatFeePercentage } from "@/modules/payments/commission";

export default async function CommissionPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string | string[] }>;
}) {
  if (!(await getVerifiedAuthClaims()))
    redirect("/sign-in?next=%2Fadmin%2Fcommissions");
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { provider: id } = await searchParams;
  const provider = id !== undefined ? await getAdminProviderById(id) : null;
  if (id !== undefined && !provider) notFound();
  const { locale, messages } = await getRequestMessages();
  const zh = locale === "zh";
  const client = await createSupabaseServerClient();
  const query = client
    .from("commission_rules")
    .select("provider_id,fee_bps,trial_start,trial_months,revision");
  const { data, error } = await (provider
    ? query.or(`provider_id.is.null,provider_id.eq.${provider.id}`)
    : query.is("provider_id", null));
  const global = data?.find((row) => row.provider_id === null);
  const override = data?.find((row) => row.provider_id === provider?.id);
  const values = provider
    ? (override ?? {
        fee_bps: null,
        trial_start: null,
        trial_months: null,
        revision: 0,
      })
    : global;
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section className="mx-auto max-w-2xl space-y-5">
        <Link
          className="text-accent underline"
          href={provider ? `/admin/providers/${provider.id}` : "/admin"}
        >
          {provider ? provider.name : messages.adminWorkspace}
        </Link>
        <h1 className="text-3xl font-semibold">
          {zh ? "佣金与体验期" : "Commission & trials"}
        </h1>
        <h2 className="text-xl font-semibold">
          {provider?.name ?? (zh ? "全平台默认设置" : "Platform defaults")}
        </h2>
        {error || !global || !values || global.fee_bps === null ? (
          <p role="alert">{messages.adminOperationFailed}</p>
        ) : (
          <>
            {provider ? (
              <div className="bg-surface-muted rounded-xl p-4 text-sm">
                <Link
                  className="text-accent underline"
                  href="/admin/commissions"
                >
                  {zh ? "全平台默认设置" : "Platform defaults"}
                </Link>
                <p>
                  {formatFeePercentage(global.fee_bps)} ·{" "}
                  {global.trial_months
                    ? zh
                      ? `从 ${global.trial_start} 起免佣 ${global.trial_months} 个月`
                      : `${global.trial_months} months from ${global.trial_start}`
                    : zh
                      ? "未开启体验期"
                      : "No trial"}
                </p>
              </div>
            ) : (
              <p>
                {zh
                  ? "适用于沿用平台设置的机构。可在机构编辑页分别调整佣金和体验期。"
                  : "Applies to providers using platform defaults. Override either setting on a provider’s edit page."}
              </p>
            )}
            <RuleEditor
              key={provider?.id ?? "global"}
              scope={provider?.id ?? "global"}
              values={values}
              zh={zh}
            />
          </>
        )}
      </section>
    </AppShell>
  );
}
