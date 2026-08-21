import type { ReactNode } from "react";

import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getCurrentAdminForNavigation } from "@/modules/authorization/server/get-current-admin-for-navigation";

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { locale, messages } = await getRequestMessages();
  const isAdmin = await getCurrentAdminForNavigation();
  return (
    <AppShell
      authenticated
      isAdmin={isAdmin}
      locale={locale}
      messages={messages}
    >
      {children}
    </AppShell>
  );
}
