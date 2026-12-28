import type { ReactNode } from "react";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function ClaimsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { locale, messages } = await getRequestMessages();
  return (
    <ProviderShell locale={locale} messages={messages}>
      {children}
    </ProviderShell>
  );
}
