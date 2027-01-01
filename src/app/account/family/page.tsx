import { Growth } from "@/modules/campus/learning";
import { FamilyProgress } from "@/modules/campus/register";
import { FamilyRecords } from "@/modules/campus/family-records";
import { Balances } from "@/modules/learning/balances";
import { StudentBoard } from "@/modules/learning/board";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import {
  getFamilyChildren,
  getFamilyFavorites,
} from "@/modules/families/server";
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
    <div className="space-y-6">
      <div className="dashboard-card space-y-1 p-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {isZh ? "家庭档案与收藏" : "Family & Saved Activities"}
        </h1>
        <p className="text-muted text-sm">
          {isZh
            ? "报名时机构和授课教师可按权限查看孩子姓名。已有报名记录的档案可编辑，不能删除。"
            : "Providers and assigned teachers can see enrolled names. Profiles with booking history can be edited but not removed."}
        </p>
      </div>

      <Growth zh={isZh} />
      <FamilyProgress zh={isZh} />
      <FamilyRecords
        kids={children.map((c) => ({ id: c.id, name: c.display_name }))}
        zh={isZh}
      />
      <Balances locale={locale} />
      <StudentBoard mode="family" locale={locale} />
      <section className="space-y-4">
        <h2 className="text-lg font-bold">
          {isZh
            ? `孩子档案（${children.length}）`
            : `Children (${children.length})`}
        </h2>
        <FamilyChildrenManager childrenList={children} locale={locale} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">
          {isZh
            ? `已收藏的服务机构（${favorites.length}）`
            : `Saved Providers (${favorites.length})`}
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
    </div>
  );
}
