import Link from "next/link";
import { redirect } from "next/navigation";

import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getProviderLocations } from "@/modules/locations/server";
import { getProviderPrograms } from "@/modules/programs/server";
import { getManageableProviders } from "@/modules/providers/portal-server";
import { getProviderSessions } from "@/modules/sessions/server";

export default async function ProviderPortalPage({
  searchParams,
}: {
  searchParams?: Promise<{ provider?: string }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/provider/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/provider", "/provider"))}`,
    );

  const { locale, messages } = await getRequestMessages();
  const result = await getManageableProviders();
  if (result.error) {
    return (
      <ProviderShell
        locale={locale}
        messages={messages}
        provider={{
          id: "unavailable",
          name: messages.providerPortal,
          slug: "",
          status: "inactive",
        }}
      >
        <p className="text-danger" role="alert">
          {messages.providerPortalLoadError}
        </p>
      </ProviderShell>
    );
  }

  if (result.providers.length === 0) {
    return (
      <div className="min-h-screen">
        <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-6 px-4 py-10 sm:px-6">
          <h1 className="text-4xl font-bold">{messages.providerPortal}</h1>
          <p className="text-muted">{messages.providerPortalEmpty}</p>
          <div className="flex flex-wrap gap-3">
            <Link
              className="bg-accent rounded-md px-4 py-3 font-semibold text-white"
              href="/provider/create"
            >
              {messages.providerPortalCreate}
            </Link>
            <Link
              className="border-border rounded-md border px-4 py-3 font-semibold underline"
              href="/providers"
            >
              {messages.providerPortalClaimExisting}
            </Link>
            <Link
              className="border-border rounded-md border px-4 py-3 font-semibold underline"
              href="/claim"
            >
              {messages.providerClaimAction}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const requestedProvider = (await searchParams)?.provider;
  const selected =
    result.providers.find((provider) => provider.id === requestedProvider) ??
    result.providers[0];
  const [locations, programs, sessions] = await Promise.all([
    getProviderLocations(selected.id),
    getProviderPrograms(selected.id),
    getProviderSessions(selected.id),
  ]);

  return (
    <ProviderShell locale={locale} messages={messages} provider={selected}>
      <section className="space-y-8" aria-labelledby="provider-dashboard-title">
        <header className="space-y-2">
          <p className="text-accent text-xs font-bold tracking-wide uppercase">
            {messages.providerNavOverview}
          </p>
          <h1 id="provider-dashboard-title" className="text-4xl font-bold">
            {selected.name}
          </h1>
          <p className="text-muted">{messages.providerPortalDescription}</p>
        </header>
        {result.providers.length > 1 ? (
          <form
            className="border-border bg-surface rounded-xl border p-4"
            method="get"
          >
            <label className="grid max-w-md gap-1 text-sm font-semibold">
              {messages.providerNavSelectProvider}
              <select
                className="border-border min-h-10 rounded-md border px-3"
                name="provider"
                defaultValue={selected.id}
              >
                {result.providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                  </option>
                ))}
              </select>
            </label>
          </form>
        ) : null}
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          aria-label={messages.providerNavOverview}
        >
          {[
            [
              messages.providerNavLocations,
              locations.locations.length,
              "#locations",
            ],
            [
              messages.providerNavPrograms,
              programs.programs.length,
              "#programs",
            ],
            [
              messages.providerNavSessions,
              sessions.sessions.length,
              "#sessions",
            ],
            [
              messages.providerNavStatus,
              selected.status === "active"
                ? messages.adminStatusActive
                : messages.adminStatusInactive,
              "#profile",
            ],
          ].map(([label, value, hash]) => (
            <Link
              className="border-border bg-surface rounded-xl border p-4"
              href={`/provider/${selected.id}${hash}`}
              key={label}
            >
              <span className="text-muted block text-sm">{label}</span>
              <strong className="mt-2 block text-2xl">{value}</strong>
            </Link>
          ))}
        </div>
        <section
          className="border-border bg-surface rounded-xl border p-5"
          aria-labelledby="provider-dashboard-next-title"
        >
          <h2
            id="provider-dashboard-next-title"
            className="text-xl font-semibold"
          >
            {messages.providerNavNextSteps}
          </h2>
          <p className="text-muted mt-2">
            {messages.providerNavNextStepsDescription}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              className="bg-accent rounded-md px-4 py-3 font-semibold text-white"
              href={`/provider/${selected.id}#profile`}
            >
              {messages.providerPortalEdit}
            </Link>
            <Link
              className="border-border rounded-md border px-4 py-3 font-semibold underline"
              href={
                selected.status === "active"
                  ? `/providers/${selected.slug}`
                  : `/provider/${selected.id}/preview`
              }
            >
              {messages.providerNavPublicPage}
            </Link>
          </div>
        </section>
      </section>
    </ProviderShell>
  );
}
