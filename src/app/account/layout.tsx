import type { ReactNode } from "react";

import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell authenticated locale={locale} messages={messages}>
      {children}
    </AppShell>
  );
}
