import { getManageableProviders } from "@/modules/providers/portal-server";
import { OnboardingGuide } from "@/modules/providers/components/onboarding";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import {
  ProviderInventoryModule,
  ProviderLocationsModule,
  ProviderOccurrencesModule,
  ProviderProgramsModule,
  ProviderProfileModule,
  ProviderSessionsModule,
} from "./modules";

function ModuleFallback({
  label,
  loadingLabel,
}: {
  label: string;
  loadingLabel: string;
}) {
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-label={label}
    >
      <p className="text-muted" role="status">
        {loadingLabel}
      </p>
    </section>
  );
}

export default async function ProviderEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(await getVerifiedAuthClaims()))
    redirect(`/provider/sign-in?next=${encodeURIComponent(`/provider/${id}`)}`);
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("provider_get_manageable", {
    p_provider_id: id,
  });
  const provider =
    !error && data && !Array.isArray(data) && typeof data.id === "string"
      ? data
      : null;
  if (!provider) notFound();
  const [{ locale, messages }, portfolio] = await Promise.all([
    getRequestMessages(),
    getManageableProviders(),
  ]);
  const loading = (label: string) => `${messages.loadingPage}: ${label}`;
  return (
    <ProviderShell
      locale={locale}
      messages={messages}
      provider={provider}
      providers={portfolio.providers}
    >
      <section className="space-y-6">
        <h1 className="text-4xl font-bold">
          {provider.name} · {messages.providerPortalEdit}
        </h1>
        <OnboardingGuide
          locale={locale}
          id={id}
          active={provider.status === "active"}
        />
        <Suspense
          fallback={
            <ModuleFallback
              label={messages.providerNavProfile}
              loadingLabel={loading(messages.providerNavProfile)}
            />
          }
        >
          <ProviderProfileModule provider={provider} messages={messages} />
        </Suspense>
        <Suspense
          fallback={
            <ModuleFallback
              label={messages.providerNavLocations}
              loadingLabel={loading(messages.providerNavLocations)}
            />
          }
        >
          <ProviderLocationsModule providerId={id} messages={messages} />
        </Suspense>
        <Suspense
          fallback={
            <ModuleFallback
              label={messages.providerNavPrograms}
              loadingLabel={loading(messages.providerNavPrograms)}
            />
          }
        >
          <ProviderProgramsModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
        <Suspense
          fallback={
            <ModuleFallback
              label={messages.providerNavSessions}
              loadingLabel={loading(messages.providerNavSessions)}
            />
          }
        >
          <ProviderSessionsModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
        <Suspense
          fallback={
            <ModuleFallback
              label={messages.providerNavOccurrences}
              loadingLabel={loading(messages.providerNavOccurrences)}
            />
          }
        >
          <ProviderOccurrencesModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
        <Suspense
          fallback={
            <ModuleFallback
              label={messages.providerNavInventory}
              loadingLabel={loading(messages.providerNavInventory)}
            />
          }
        >
          <ProviderInventoryModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
      </section>
    </ProviderShell>
  );
}
