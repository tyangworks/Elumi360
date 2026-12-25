import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getFamilyChildren, getFamilyFavorites } from "@/modules/families/server";
import { FamilyChildrenManager } from "@/modules/families/components/family-manager";

export default async function FamilyPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Ffamily");

  const [{ locale }, { children }, { favorites }] = await Promise.all([
    getRequestMessages(),
    getFamilyChildren(),
    getFamilyFavorites(),
  ]);
  const isZh = locale === "zh";

  return (
    <section className="mx-auto w-full max-w-3xl space-y-8">
      <div className="space-y-2">
        <Link className="text-muted text-sm underline" href="/account">
          ← {isZh ? "返回账户" : "Back to Account"}
        </Link>
        <h1 className="text-3xl font-bold">
          {isZh ? "家庭档案与收藏" : "Family & Saved Activities"}
        </h1>
        <p className="text-muted text-sm">
          {isZh
            ? "孩子资料仅对您本人可见，用于在报名课程时快速填写。"
            : "Child profiles are private to your account and speed up enrollment."}
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          {isZh ? "孩子档案" : "Children"}
        </h2>
        <FamilyChildrenManager childrenList={children} locale={locale} />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          {isZh ? "已收藏的服务机构" : "Saved Providers"}
        </h2>
        {favorites.length === 0 ? (
          <p className="text-muted text-sm">
            {isZh ? "暂未收藏任何机构。" : "No saved providers yet."}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {favorites.map((fav) => (
              <li
                key={fav.id}
                className="border-border bg-surface rounded-xl border p-4"
              >
                <Link
                  className="text-accent font-semibold underline"
                  href={fav.provider_slug ? `/providers/${fav.provider_slug}` : "/providers"}
                >
                  {fav.provider_name ?? fav.provider_id}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
