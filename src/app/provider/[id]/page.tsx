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

function ModuleFallback({ label }: { label: string }) {
  return (
    <section
      className="border-border bg-surface rounded-2xl border p-5"
      aria-label={label}
    >
      <p className="text-muted" role="status">
        Loading {label.toLowerCase()}…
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
  const { locale, messages } = await getRequestMessages();
  return (
    <ProviderShell locale={locale} messages={messages} provider={provider}>
      <section className="space-y-6">
        <h1 className="text-4xl font-bold">{messages.providerPortalEdit}</h1>
        <Suspense fallback={<ModuleFallback label="Profile" />}>
          <ProviderProfileModule provider={provider} messages={messages} />
        </Suspense>
        <Suspense fallback={<ModuleFallback label="Locations" />}>
          <ProviderLocationsModule providerId={id} messages={messages} />
        </Suspense>
        <Suspense fallback={<ModuleFallback label="Programs" />}>
          <ProviderProgramsModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
        <Suspense fallback={<ModuleFallback label="Sessions" />}>
          <ProviderSessionsModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
        <Suspense fallback={<ModuleFallback label="Occurrences" />}>
          <ProviderOccurrencesModule
            providerId={id}
            locale={locale}
            messages={messages}
          />
        </Suspense>
        <Suspense fallback={<ModuleFallback label="Inventory" />}>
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
