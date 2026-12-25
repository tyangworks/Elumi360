import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountDashboardLayout } from "@/components/shared/account-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getFamilyChildren, getFamilyFavorites } from "@/modules/families/server";
import { getNotifications } from "@/modules/inquiries/server";
import { FamilyChildrenManager } from "@/modules/families/components/family-manager";

export default async function FamilyPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Ffamily");

  const [{ locale }, { children }, { favorites }, { unreadCount }] =
    await Promise.all([
      getRequestMessages(),
      getFamilyChildren(),
      getFamilyFavorites(),
      getNotifications(),
    ]);
  const isZh = locale === "zh";

  return (
    <AccountDashboardLayout locale={locale} unreadCount={unreadCount}>
      <div className="dashboard-card space-y-1 p-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {isZh ? "家庭档案与收藏" : "Family & Saved Activities"}
        </h1>
        <p className="text-muted text-sm">
          {isZh
            ? "孩子资料仅对您本人可见，支持随时编辑；删除操作需要二次确认以防误删。"
            : "Child profiles are private to your account. Edit anytime; removal requires confirmation."}
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">
          {isZh ? `孩子档案（${children.length}）` : `Children (${children.length})`}
        </h2>
        <FamilyChildrenManager childrenList={children} locale={locale} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">
          {isZh ? `已收藏的服务机构（${favorites.length}）` : `Saved Providers (${favorites.length})`}
        </h2>
        {favorites.length === 0 ? (
          <p className="dashboard-card text-muted p-5 text-sm">
            {isZh ? "暂未收藏任何机构。" : "No saved providers yet."}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {favorites.map((fav) => (
              <li key={fav.id} className="dashboard-card-hover p-4">
                <Link
                  className="text-accent font-semibold hover:underline"
                  href={
                    fav.provider_slug
                      ? `/providers/${fav.provider_slug}`
                      : "/providers"
                  }
                >
                  {fav.provider_name ?? fav.provider_id} →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AccountDashboardLayout>
  );
}
