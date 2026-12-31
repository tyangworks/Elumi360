import type { ReactNode } from "react";

import { AccountDashboardLayout } from "@/components/shared/account-shell";
import Link from "next/link";
import { WorkspaceSwitch } from "@/components/shared/workspace-switch";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { getRequestMessages } from "@/lib/i18n/server";
import { getCurrentAdminForNavigation } from "@/modules/authorization/server/get-current-admin-for-navigation";
import { getNotifications } from "@/modules/inquiries/server";

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ locale, messages }, isAdmin, notifications] = await Promise.all([
    getRequestMessages(),
    getCurrentAdminForNavigation(),
    getNotifications(false, undefined, true).catch(() => ({
      notifications: [],
      unreadCount: 0,
      error: false,
    })),
  ]);

  return (
    <div className="bg-background min-h-screen">
      <header className="border-border bg-surface sticky top-0 z-30 border-b">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Link
            href="/"
            className="text-accent text-lg font-bold tracking-tight"
          >
            Elumi360{" "}
            <span className="text-muted block text-xs font-semibold sm:inline">
              {locale === "zh"
                ? "家长端"
                : locale === "fr"
                  ? "Famille"
                  : "Family"}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/discover"
              className="text-accent hidden text-sm font-semibold sm:block"
            >
              {messages.discoverActivities}
            </Link>
            <WorkspaceSwitch locale={locale} current="family" admin={isAdmin} />
            <LanguageSwitcher locale={locale} messages={messages} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <AccountDashboardLayout
          locale={locale}
          unreadCount={notifications.unreadCount}
        >
          {children}
        </AccountDashboardLayout>
      </main>
    </div>
  );
}
