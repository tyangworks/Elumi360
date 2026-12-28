import Link from "next/link";

import type { Messages } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/i18n/locales";
import type { ManagedProvider } from "@/modules/providers/portal";
import { LocationManager } from "@/modules/locations/components/location-manager";
import { getProviderLocations } from "@/modules/locations/server";
import { InventoryManager } from "@/modules/inventory/components/inventory-manager";
import { getProviderInventoryForProvider } from "@/modules/inventory/server";
import { OccurrenceManager } from "@/modules/occurrences/components/occurrence-manager";
import { getProviderOccurrencesForProvider } from "@/modules/occurrences/server";
import { ProgramManager } from "@/modules/programs/components/program-manager";
import { getProviderPrograms } from "@/modules/programs/server";
import {
  ProviderPortalForm,
  ProviderTaxonomyForm,
} from "@/modules/providers/portal-form";
import {
  getProviderMemberships,
  getProviderTaxonomyOptions,
} from "@/modules/providers/portal-server";
import { SessionManager } from "@/modules/sessions/components/session-manager";
import { getProviderSessions } from "@/modules/sessions/server";

export async function ProviderProfileModule({
  provider,
  messages,
}: {
  provider: ManagedProvider;
  messages: Messages;
}) {
  const [taxonomy, memberships, campuses] = await Promise.all([
    getProviderTaxonomyOptions(provider.id),
    getProviderMemberships(provider.id),
    getProviderLocations(provider.id),
  ]);
  return (
    <>
      <section id="profile" aria-labelledby="provider-profile-title">
        <h2 id="provider-profile-title" className="sr-only">
          {messages.providerNavProfile}
        </h2>
        <ProviderPortalForm
          campuses={campuses.locations
            .filter((l) => l.status === "active")
            .map(({ name, id, city, region, is_default }) => ({
              name,
              id,
              city,
              region,
              is_default,
            }))}
          provider={provider}
          messages={messages}
          taxonomy={taxonomy.options}
        />
      </section>
      {!taxonomy.error ? (
        <ProviderTaxonomyForm
          providerId={provider.id}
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
        <p className="mt-3 text-sm">
          <Link
            className="underline"
            href={`/provider/claims?provider=${provider.id}`}
          >
            {messages.providerClaimAction}
          </Link>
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
                {membership.display_name ?? messages.providerManagers} ·{" "}
                {membership.role}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export async function ProviderLocationsModule({
  providerId,
  messages,
}: {
  providerId: string;
  messages: Messages;
}) {
  const result = await getProviderLocations(providerId);
  return (
    <LocationManager
      providerId={providerId}
      locations={result.locations}
      error={result.error}
      messages={messages}
    />
  );
}

export async function ProviderProgramsModule({
  providerId,
  locale,
  messages,
}: {
  providerId: string;
  locale: Locale;
  messages: Messages;
}) {
  const [taxonomy, locations, programs] = await Promise.all([
    getProviderTaxonomyOptions(providerId),
    getProviderLocations(providerId),
    getProviderPrograms(providerId),
  ]);
  return (
    <ProgramManager
      providerId={providerId}
      programs={programs.programs}
      locations={locations.locations}
      categories={taxonomy.options.categories}
      error={programs.error || taxonomy.error || locations.error}
      locale={locale}
      messages={messages}
    />
  );
}

export async function ProviderSessionsModule({
  providerId,
  locale,
  messages,
}: {
  providerId: string;
  locale: Locale;
  messages: Messages;
}) {
  const [programs, locations, sessions] = await Promise.all([
    getProviderPrograms(providerId),
    getProviderLocations(providerId),
    getProviderSessions(providerId),
  ]);
  return (
    <SessionManager
      providerId={providerId}
      programs={programs.programs}
      locations={locations.locations}
      sessions={sessions.sessions}
      error={programs.error || locations.error || sessions.error}
      locale={locale}
      messages={messages}
    />
  );
}

export async function ProviderOccurrencesModule({
  providerId,
  locale,
  messages,
}: {
  providerId: string;
  locale: Locale;
  messages: Messages;
}) {
  const [sessions, locations, occurrences] = await Promise.all([
    getProviderSessions(providerId),
    getProviderLocations(providerId),
    getProviderOccurrencesForProvider(providerId),
  ]);
  return (
    <OccurrenceManager
      providerId={providerId}
      sessions={sessions.sessions}
      occurrences={occurrences.occurrences}
      locations={locations.locations}
      locale={locale}
      messages={messages}
      error={sessions.error || locations.error || occurrences.error}
    />
  );
}

export async function ProviderInventoryModule({
  providerId,
  locale,
  messages,
}: {
  providerId: string;
  locale: Locale;
  messages: Messages;
}) {
  const [occurrences, inventory] = await Promise.all([
    getProviderOccurrencesForProvider(providerId),
    getProviderInventoryForProvider(providerId),
  ]);
  return (
    <InventoryManager
      providerId={providerId}
      occurrences={occurrences.occurrences}
      inventory={inventory.inventory}
      locale={locale}
      messages={messages}
      error={occurrences.error || inventory.error}
    />
  );
}
