import type { ReactNode } from "react";

import { AccountDashboardLayout } from "@/components/shared/account-shell";
import { AppShell } from "@/components/shared/app-shell";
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
    getNotifications().catch(() => ({
      notifications: [],
      unreadCount: 0,
      error: false,
    })),
  ]);

  return (
    <AppShell
      authenticated
      isAdmin={isAdmin}
      locale={locale}
      messages={messages}
    >
      <AccountDashboardLayout
        locale={locale}
        unreadCount={notifications.unreadCount}
      >
        {children}
      </AccountDashboardLayout>
    </AppShell>
  );
}
