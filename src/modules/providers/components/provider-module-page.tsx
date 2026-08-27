import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";

import { ProviderShell } from "@/components/shared/provider-shell";
import { PageHeader } from "@/components/shared/provider-ui";
import { getRequestMessages } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n/messages";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getManageableProvider } from "@/modules/providers/portal-server";
import { getManageableProviders } from "@/modules/providers/portal-server";

export async function ProviderModulePage({
  id,
  title,
  children,
}: {
  id: string;
  title: (messages: Messages) => string;
  children: (args: {
    provider: Awaited<ReturnType<typeof getManageableProvider>>;
    locale: Awaited<ReturnType<typeof getRequestMessages>>["locale"];
    messages: Awaited<ReturnType<typeof getRequestMessages>>["messages"];
  }) => ReactNode;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims) {
    redirect(
      `/provider/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath(`/provider/${id}`, "/provider"))}`,
    );
  }
  const [provider, providersResult, requestMessages] = await Promise.all([
    getManageableProvider(id),
    getManageableProviders(),
    getRequestMessages(),
  ]);
  if (!provider) notFound();
  return (
    <ProviderShell
      locale={requestMessages.locale}
      messages={requestMessages.messages}
      provider={provider}
      providers={providersResult.providers}
    >
      <PageHeader
        eyebrow={requestMessages.messages.providerPortal}
        title={title(requestMessages.messages)}
        description={provider.name}
      />
      {children({
        provider,
        locale: requestMessages.locale,
        messages: requestMessages.messages,
      })}
    </ProviderShell>
  );
}
