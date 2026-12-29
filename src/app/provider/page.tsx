import { Operations } from "@/modules/operations/board";
import {
  OnboardingGuide,
  ClaimProgress,
} from "@/modules/providers/components/onboarding";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getProviderLocations } from "@/modules/locations/server";
import { getProviderPrograms } from "@/modules/programs/server";
import { getProviderWorkspace } from "@/modules/providers/portal-server";
import { getProviderSessions } from "@/modules/sessions/server";
import { resolveProviderEntryDestination } from "@/modules/providers/portal";

export default async function ProviderPortalPage({
  searchParams,
}: {
  searchParams?: Promise<{
    provider?: string;
    month?: string;
    campus?: string;
  }>;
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
      <ProviderShell locale={locale} messages={messages}>
        <p className="text-danger" role="alert">
          {messages.providerPortalLoadError}
        </p>
      </ProviderShell>
    );
  }

  if (result.providers.length === 0 && result.claims.length === 0) {
    return (
      <ProviderShell locale={locale} messages={messages}>
        <section className="mx-auto flex min-h-[52vh] w-full max-w-3xl flex-col justify-center gap-6 px-4 py-10 sm:px-6">
          <h1 className="text-4xl font-bold">{messages.providerPortal}</h1>
          <OnboardingGuide locale={locale} />
          <p className="text-muted">
            {locale === "zh"
              ? "先搜索机构名称。已收录的机构请提交认领，未收录的机构可新建资料。"
              : locale === "fr"
                ? "Recherchez votre établissement avant de créer une fiche."
                : "Search for your organization first. Claim an existing listing or create one if it is missing."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              className="bg-accent rounded-lg px-4 py-3 font-semibold text-white"
              href="/provider/claims"
            >
              {messages.providerPortalClaimExisting}
            </Link>
            <Link
              className="border-border rounded-md border px-4 py-3 font-semibold underline"
              href="/provider/create"
            >
              {messages.providerPortalCreate}
            </Link>
          </div>
        </section>
      </ProviderShell>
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
            href={"/provider?provider=" + provider.id}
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
                    : claim.status === "needs_information"
                      ? messages.providerClaimNeedsInformation
                      : claim.status === "under_review"
                        ? messages.providerClaimUnderReview
                        : messages.providerClaimPending}
            </span>
            <ClaimProgress claim={claim} locale={locale} />
            <p className="text-muted mt-3 text-sm">
              <Link
                className="text-accent underline"
                href={"/provider/claims#claim-" + claim.id}
              >
                {claim.status === "needs_information"
                  ? messages.providerClaimNeedsInformation
                  : messages.providerClaimsHistory}{" "}
                →
              </Link>
            </p>
          </article>
        ))}
      </div>
    </section>
  ) : null;

  if (result.providers.length === 0) {
    return (
      <ProviderShell locale={locale} messages={messages}>
        <section className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
          <header className="space-y-2">
            <h1 className="text-4xl font-bold">{messages.providerPortal}</h1>
            <p className="text-muted">{messages.providerPortalDescription}</p>
          </header>
          <div className="flex flex-wrap gap-3">
            <Link
              className="border-border rounded-md border px-4 py-3 font-semibold underline"
              href="/provider/claims"
            >
              {messages.providerPortalClaimExisting}
            </Link>
          </div>
          {claimsSection}
          <Link className="text-accent underline" href="/provider/create">
            {messages.providerPortalCreate} →
          </Link>
        </section>
      </ProviderShell>
    );
  }

  const params = await searchParams;
  const requestedProvider =
    typeof params?.provider === "string" ? params.provider.trim() : undefined;
  const entryDestination = resolveProviderEntryDestination(
    result.providers.length,
  );
  if (
    requestedProvider === "all" ||
    (!requestedProvider && entryDestination === "workspace")
  ) {
    return (
      <ProviderShell
        locale={locale}
        messages={messages}
        providers={result.providers}
      >
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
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
                className="border-border rounded-md border px-4 py-3 font-semibold underline"
                href="/provider/claims"
              >
                {messages.providerPortalClaimExisting}
              </Link>
              <Link
                className="border-border rounded-md border px-4 py-3 font-semibold underline"
                href="/provider/create"
              >
                {messages.providerPortalCreate}
              </Link>
            </div>
          </section>
        </section>
      </ProviderShell>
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
        {selected.status === "active" && (
          <Operations
            org={selected.id}
            zh={locale === "zh"}
            month={typeof params?.month === "string" ? params.month : undefined}
            campus={
              typeof params?.campus === "string" ? params.campus : undefined
            }
          />
        )}
        <section className="dashboard-card space-y-3 p-5">
          <h2 className="text-lg font-bold">
            {locale === "zh"
              ? "入驻清单"
              : locale === "fr"
                ? "Étapes de configuration"
                : "Setup checklist"}
          </h2>
          {locations.error || programs.error || sessions.error ? (
            <p role="alert">{messages.providerPortalLoadError}</p>
          ) : (
            <ol className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  [
                    true,
                    locale === "zh"
                      ? "已建档 · 编辑资料"
                      : locale === "fr"
                        ? "Fiche créée · Modifier"
                        : "Listing created · Edit profile",
                    "profile",
                  ],
                  [
                    locations.locations.some((l) => l.status === "active"),
                    messages.providerNavLocations,
                    "locations",
                  ],
                  [
                    selected.status === "active",
                    (locale === "zh"
                      ? "机构状态 · "
                      : locale === "fr"
                        ? "Établissement · "
                        : "Organization · ") +
                      (selected.status === "active"
                        ? messages.adminStatusActive
                        : messages.adminStatusInactive),
                    "preview",
                  ],
                  [
                    programs.programs.some((p) => p.status === "published"),
                    messages.providerNavPrograms,
                    "programs",
                  ],
                  [
                    sessions.sessions.some((p) => p.status === "published"),
                    messages.providerNavSessions,
                    "sessions",
                  ],
                ] as const
              ).map(([done, label, path]) => (
                <li key={path}>
                  <Link
                    className="hover:bg-surface-muted block rounded-lg p-2 underline"
                    href={"/provider/" + selected.id + "/" + path}
                  >
                    {done ? "✓" : "○"} {label}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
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
              "/locations",
            ],
            [
              messages.providerNavPrograms,
              programs.programs.length,
              "/programs",
            ],
            [
              messages.providerNavSessions,
              sessions.sessions.length,
              "/sessions",
            ],
            [
              messages.providerNavStatus,
              selected.status === "active"
                ? messages.adminStatusActive
                : messages.adminStatusInactive,
              "/profile",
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
              href={`/provider/${selected.id}/profile`}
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
