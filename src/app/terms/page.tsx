import type { Metadata } from "next";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getRequestMessages();
  return {
    title:
      locale === "zh" ? "服务条款 | Elumi360" : "Terms of Service | Elumi360",
  };
}

export default async function TermsPage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell locale={locale} messages={messages}>
      <article className="mx-auto w-full max-w-3xl space-y-6">
        <h1 className="text-3xl font-bold sm:text-4xl">
          {locale === "zh" ? "服务条款" : "Terms of Service"}
        </h1>
        <p className="text-muted text-sm">
          {locale === "zh"
            ? "生效说明：本页面为上线前服务条款框架，正式发布前需由法务审核。"
            : "Notice: This is a pre-launch terms framework. Legal review is required before production launch."}
        </p>
        <section className="space-y-3 leading-7">
          <h2 className="text-xl font-semibold">
            {locale === "zh"
              ? "1. 平台角色与交易"
              : "1. Marketplace & Payments"}
          </h2>
          <p className="text-muted">
            {locale === "zh"
              ? "Elumi360 连接家庭与本地活动机构。课程费用通过 Stripe Connect（默认加元 CAD）结算，平台按约定比例收取服务佣金。"
              : "Elumi360 connects families with local activity providers. Tuition payments are settled via Stripe Connect (default currency CAD) with a disclosed platform service fee."}
          </p>
        </section>
        <section className="space-y-3 leading-7">
          <h2 className="text-xl font-semibold">
            {locale === "zh" ? "2. 取消与退款" : "2. Cancellations & Refunds"}
          </h2>
          <p className="text-muted">
            {locale === "zh"
              ? "报名取消后系统会自动释放相应名额并更新订单状态；具体退款规则以各机构在课程页面公布及法律要求为准。"
              : "Cancelling an enrollment automatically releases held or confirmed inventory and updates the order ledger. Refund eligibility follows the provider policy and applicable law."}
          </p>
        </section>
      </article>
    </AppShell>
  );
}
