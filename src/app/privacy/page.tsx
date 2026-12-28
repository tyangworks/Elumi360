import type { Metadata } from "next";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getRequestMessages();
  return {
    title:
      locale === "zh" ? "隐私政策 | Elumi360" : "Privacy Policy | Elumi360",
  };
}

export default async function PrivacyPage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell locale={locale} messages={messages}>
      <article className="mx-auto w-full max-w-3xl space-y-6">
        <h1 className="text-3xl font-bold sm:text-4xl">
          {locale === "zh" ? "隐私政策" : "Privacy Policy"}
        </h1>
        <p className="text-muted text-sm">
          {locale === "zh"
            ? "生效说明：本页面为上线前隐私政策框架，正式发布前需由法务审核。"
            : "Notice: This is a pre-launch privacy policy framework. Legal review is required before production launch."}
        </p>
        <section className="space-y-3 leading-7">
          <h2 className="text-xl font-semibold">
            {locale === "zh"
              ? "1. 我们收集的信息"
              : "1. Information We Collect"}
          </h2>
          <p className="text-muted">
            {locale === "zh"
              ? "我们仅收集提供课程发现、机构认领、报名预订与客户支持所需的账户信息、家庭孩子资料（仅您本人可见）及交易记录。"
              : "We collect only the account details, private family child profiles (owner-only), and enrollment records needed to operate discovery, provider claims, bookings, and support."}
          </p>
          <p className="text-muted">
            {locale === "zh"
              ? "家庭地址可选填、修改或清空，不会显示在机构资料中。场地地址可公开展示。点击使用当前位置时，浏览器会在获得定位权限后向 BigDataCloud 发送当前坐标和 IP 以获取地区建议。平台不保存这些定位坐标。打开地图导航会将目的地交给 Google 地图。"
              : locale === "fr"
                ? "Votre adresse personnelle est facultative, modifiable et privée. Les lieux des cours peuvent être publics. Après votre autorisation, la localisation envoie vos coordonnées et votre IP à BigDataCloud pour suggérer une ville. Nous ne conservons pas les coordonnées GPS. Les itinéraires transmettent la destination à Google Maps."
                : "Your optional home address is private and can be changed or cleared. Teaching locations may be public. Choosing current location with browser permission sends your coordinates and IP to BigDataCloud for suggestions. We do not store those coordinates. Opening directions sends the destination to Google Maps."}
          </p>
        </section>
        <section className="space-y-3 leading-7">
          <h2 className="text-xl font-semibold">
            {locale === "zh"
              ? "2. 数据安全与隔离"
              : "2. Security & Access Control"}
          </h2>
          <p className="text-muted">
            {locale === "zh"
              ? "所有私有数据均受数据库行级安全策略（RLS）保护，支付敏感信息由 Stripe 安全处理，本平台不存储银行卡号。"
              : "All private data is protected by PostgreSQL Row-Level Security (RLS). Payment card details are processed directly by Stripe and are never stored on Elumi360 servers."}
          </p>
        </section>
      </article>
    </AppShell>
  );
}
