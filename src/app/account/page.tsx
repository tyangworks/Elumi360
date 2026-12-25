import Link from "next/link";
import { redirect } from "next/navigation";

import { signOutCurrentSession } from "@/modules/auth/actions";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getCurrentProfile } from "@/modules/profiles/server";
import { getFamilyChildren, getFamilyFavorites } from "@/modules/families/server";
import { getFamilyEnrollments } from "@/modules/enrollments/server";
import { getFamilyInquiries, getNotifications } from "@/modules/inquiries/server";
import { AccountDashboardLayout } from "@/components/shared/account-shell";
import { Button } from "@/components/ui/button";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function AccountPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount");

  const [
    { locale, messages },
    { profile },
    childrenData,
    favoritesData,
    enrollmentsData,
    inquiriesData,
    notificationsData,
  ] = await Promise.all([
    getRequestMessages(),
    getCurrentProfile(),
    getFamilyChildren(),
    getFamilyFavorites(),
    getFamilyEnrollments(),
    getFamilyInquiries(),
    getNotifications(),
  ]);
  const isZh = locale === "zh";

  return (
    <AccountDashboardLayout
      locale={locale}
      unreadCount={notificationsData.unreadCount}
    >
      {/* Header Card */}
      <div className="dashboard-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="space-y-1">
          <h1 id="account-title" className="text-2xl font-bold sm:text-3xl">
            {messages.yourAccount}
          </h1>
          <p className="text-muted text-sm">
            {profile?.display_name ? `${profile.display_name} · ` : ""}
            {claims.email ?? messages.signedIn}
          </p>
        </div>
        <form action={signOutCurrentSession}>
          <Button type="submit" variant="outline">
            {messages.signOut}
          </Button>
        </form>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Link href="/account/family" className="kpi-card hover:border-border-strong">
          <p className="text-muted text-xs font-medium">
            {isZh ? "孩子档案" : "Children"}
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold">
            {childrenData.children.length}
          </p>
        </Link>
        <Link href="/account/enrollments" className="kpi-card hover:border-border-strong">
          <p className="text-muted text-xs font-medium">
            {isZh ? "我的报名" : "Enrollments"}
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold">
            {enrollmentsData.enrollments.length}
          </p>
        </Link>
        <Link href="/account/family" className="kpi-card hover:border-border-strong">
          <p className="text-muted text-xs font-medium">
            {isZh ? "收藏机构" : "Saved"}
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold">
            {favoritesData.favorites.length}
          </p>
        </Link>
        <Link href="/account/notifications" className="kpi-card hover:border-border-strong">
          <p className="text-muted text-xs font-medium">
            {isZh ? "未读通知" : "Unread"}
          </p>
          <p className="text-accent tabular-nums mt-1.5 text-2xl font-bold">
            {notificationsData.unreadCount}
          </p>
        </Link>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="dashboard-card space-y-3 p-5">
          <h2 className="text-base font-bold">
            {isZh ? "家庭与课程中心" : "Family & Activities"}
          </h2>
          <nav aria-label="Family links" className="grid gap-2 text-sm">
            <Link className="text-accent hover:underline" href="/account/family">
              {isZh ? "管理孩子档案与收藏 →" : "Manage Children & Saved →"}
            </Link>
            <Link className="text-accent hover:underline" href="/account/enrollments">
              {isZh ? "查看报名订单与模拟支付 →" : "View Enrollments & Checkout →"}
            </Link>
            <Link className="text-accent hover:underline" href="/account/inquiries">
              {isZh
                ? `我的咨询（${inquiriesData.inquiries.length}）→`
                : `My Inquiries (${inquiriesData.inquiries.length}) →`}
            </Link>
          </nav>
        </div>

        <div className="dashboard-card space-y-3 p-5">
          <h2 className="text-base font-bold">
            {messages.providerPortal}
          </h2>
          <nav aria-label={messages.providerNavigation} className="grid gap-2 text-sm">
            <Link className="text-accent hover:underline" href="/provider?provider=all">
              {messages.providerPortalMyProviders} →
            </Link>
            <Link className="text-accent hover:underline" href="/provider/create">
              {messages.providerPortalCreate} →
            </Link>
            <Link className="text-accent hover:underline" href="/claim">
              {messages.providerClaimAction} →
            </Link>
          </nav>
        </div>
      </div>
    </AccountDashboardLayout>
  );
}
