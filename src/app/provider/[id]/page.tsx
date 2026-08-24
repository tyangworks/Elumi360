import { notFound, redirect } from "next/navigation";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ProviderPortalForm,
  ProviderTaxonomyForm,
} from "@/modules/providers/portal-form";
import {
  getProviderMemberships,
  getProviderTaxonomyOptions,
} from "@/modules/providers/portal-server";
import { getProviderLocations } from "@/modules/locations/server";
import { LocationManager } from "@/modules/locations/components/location-manager";
import { ProgramManager } from "@/modules/programs/components/program-manager";
import { getProviderPrograms } from "@/modules/programs/server";
import { SessionManager } from "@/modules/sessions/components/session-manager";
import { getProviderSessions } from "@/modules/sessions/server";
import { OccurrenceManager } from "@/modules/occurrences/components/occurrence-manager";
import { getProviderOccurrences } from "@/modules/occurrences/server";
import { InventoryManager } from "@/modules/inventory/components/inventory-manager";
import { getProviderInventory } from "@/modules/inventory/server";

export default async function ProviderEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await getVerifiedAuthClaims()))
    redirect(
      `/provider/sign-in?next=${encodeURIComponent(`/provider/${(await params).id}`)}`,
    );
  const id = (await params).id;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("provider_get_manageable", {
    p_provider_id: id,
  });
  if (error || !data) notFound();
  const { locale, messages } = await getRequestMessages();
  const taxonomy = await getProviderTaxonomyOptions(id);
  const memberships = await getProviderMemberships(id);
  const locations = await getProviderLocations(id);
  const programs = await getProviderPrograms(id);
  const sessions = await getProviderSessions(id);
  const occurrenceResults = await Promise.all(
    sessions.sessions.map((session) => getProviderOccurrences(session.id)),
  );
  const occurrences = occurrenceResults.flatMap((result) => result.occurrences);
  const inventoryResults = await Promise.all(
    occurrences.map((occurrence) => getProviderInventory(occurrence.id)),
  );
  const inventory = inventoryResults.flatMap((result) => result.inventory);
  return (
    <ProviderShell locale={locale} messages={messages} provider={data}>
      <section className="space-y-6">
        <h1 className="text-4xl font-bold">{messages.providerPortalEdit}</h1>
        <section id="profile" aria-labelledby="provider-profile-title">
          <h2 id="provider-profile-title" className="sr-only">
            {messages.providerNavProfile}
          </h2>
          <ProviderPortalForm provider={data} messages={messages} />
        </section>
        <LocationManager
          providerId={id}
          locations={locations.locations}
          error={locations.error}
          messages={messages}
        />
        <ProgramManager
          providerId={id}
          programs={programs.programs}
          locations={locations.locations}
          categories={taxonomy.options.categories}
          error={programs.error || taxonomy.error}
          locale={locale}
          messages={messages}
        />
        <SessionManager
          providerId={id}
          programs={programs.programs}
          locations={locations.locations}
          sessions={sessions.sessions}
          error={sessions.error}
          locale={locale}
          messages={messages}
        />
        <OccurrenceManager
          providerId={id}
          sessions={sessions.sessions}
          occurrences={occurrences}
          locations={locations.locations}
          locale={locale}
          messages={messages}
          error={
            sessions.error || occurrenceResults.some((result) => result.error)
          }
        />
        <InventoryManager
          providerId={id}
          occurrences={occurrences}
          inventory={inventory}
          locale={locale}
          messages={messages}
          error={inventoryResults.some((result) => result.error)}
        />
        {!taxonomy.error ? (
          <ProviderTaxonomyForm
            providerId={id}
            taxonomy={taxonomy}
            messages={messages}
          />
        ) : (
          <p className="text-danger" role="alert">
            {messages.providerPortalLoadError}
          </p>
        )}
        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="provider-members-title"
        >
          <h2 id="provider-members-title" className="text-xl font-semibold">
            {messages.providerManagers}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {messages.providerManagersHelp}
          </p>
          <p className="mt-3 text-sm break-all">
            <span className="sr-only">{messages.providerClaimLink}: </span>
            <a
              className="underline"
              href={`/claim?provider=${id}`}
            >{`/claim?provider=${id}`}</a>
          </p>
          {memberships.error ? (
            <p className="text-danger mt-3" role="alert">
              {messages.providerPortalLoadError}
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {memberships.memberships.map((membership) => (
                <li
                  className="border-border rounded-md border p-3 text-sm"
                  key={membership.profile_id}
                >
                  {membership.display_name ?? membership.profile_id} ·{" "}
                  {membership.role} · {membership.status}
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </ProviderShell>
  );
}
