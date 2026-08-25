import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ProviderShell } from "@/components/shared/provider-shell";
import { ProviderContextSwitcher } from "@/components/shared/provider-context-switcher";
import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getProviderLocations } from "@/modules/locations/server";
import { getProviderPrograms } from "@/modules/programs/server";
import { getProviderWorkspace } from "@/modules/providers/portal-server";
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
  const result = await getProviderWorkspace();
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

  if (result.providers.length === 0 && result.claims.length === 0) {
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

  const managedSection = (
    <section className="space-y-3" aria-labelledby="managed-providers-title">
      <h2 id="managed-providers-title" className="text-xl font-semibold">
        {messages.providerPortalMyProviders}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {result.providers.map((provider) => (
          <Link
            className="border-accent bg-surface rounded-xl border-2 p-4 shadow-sm"
            href={`/provider/${provider.id}`}
            key={provider.id}
          >
            <span className="text-accent text-xs font-bold tracking-wide uppercase">
              {messages.providerWorkspaceManaged}
            </span>
            <strong className="mt-2 block text-lg">{provider.name}</strong>
            <span className="text-muted mt-1 block text-sm">
              {provider.status === "active"
                ? messages.adminStatusActive
                : messages.adminStatusInactive}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );

  const claimsSection = result.claims.length ? (
    <section className="space-y-3" aria-labelledby="workspace-claims-title">
      <h2 id="workspace-claims-title" className="text-xl font-semibold">
        {messages.providerWorkspaceClaims}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {result.claims.map(({ claim, provider }) => (
          <article
            className="border-border bg-surface rounded-xl border p-4"
            key={claim.id}
          >
            <span className="text-muted text-xs font-bold tracking-wide uppercase">
              {messages.providerWorkspaceClaim}
            </span>
            <strong className="mt-2 block text-lg">
              {provider.status === "found" && provider.provider
                ? provider.provider.name
                : messages.providerClaimUnavailable}
            </strong>
            <span className="bg-surface-muted text-muted mt-2 inline-flex rounded-full px-3 py-1 text-sm">
              {claim.status === "approved"
                ? messages.providerClaimApproved
                : claim.status === "rejected"
                  ? messages.providerClaimRejected
                  : claim.status === "withdrawn"
                    ? messages.providerClaimWithdrawn
                    : messages.providerClaimPending}
            </span>
            <p className="text-muted mt-3 text-sm">
              {messages.providerWorkspaceClaimHint}
            </p>
          </article>
        ))}
      </div>
    </section>
  ) : null;

  if (result.providers.length === 0) {
    return (
      <div className="min-h-screen">
        <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
          <header className="space-y-2">
            <h1 className="text-4xl font-bold">{messages.providerPortal}</h1>
            <p className="text-muted">{messages.providerPortalDescription}</p>
          </header>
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
          </div>
          {claimsSection}
        </main>
      </div>
    );
  }

  const requestedProvider = (await searchParams)?.provider?.trim();
  if (requestedProvider === "all") {
    return (
      <div className="min-h-screen">
        <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
          <header className="space-y-2">
            <p className="text-accent text-xs font-bold tracking-wide uppercase">
              {messages.providerPortal}
            </p>
            <h1 className="text-4xl font-bold">
              {messages.providerWorkspaceAll}
            </h1>
            <p className="text-muted">
              {messages.providerWorkspaceAccountDescription}
            </p>
          </header>
          <ProviderContextSwitcher
            messages={messages}
            providers={result.providers}
          />
          {managedSection}
          {claimsSection}
          <section
            className="border-border bg-surface rounded-xl border p-5"
            aria-labelledby="provider-workspace-actions-title"
          >
            <h2
              id="provider-workspace-actions-title"
              className="text-xl font-semibold"
            >
              {messages.providerWorkspaceSetupTitle}
            </h2>
            <p className="text-muted mt-2">
              {messages.providerWorkspaceSetupDescription}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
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
                href="/account/profile"
              >
                {messages.editProfile}
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }
  const selected = requestedProvider
    ? result.providers.find((provider) => provider.id === requestedProvider)
    : result.providers[0];
  if (!selected) notFound();
  const [locations, programs, sessions] = await Promise.all([
    getProviderLocations(selected.id),
    getProviderPrograms(selected.id),
    getProviderSessions(selected.id),
  ]);

  return (
    <ProviderShell
      locale={locale}
      messages={messages}
      provider={selected}
      providers={result.providers}
    >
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
        {managedSection}
        {claimsSection}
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
