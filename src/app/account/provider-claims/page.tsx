import Link from "next/link";
import { redirect } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getPublicProviderById } from "@/modules/providers/server";
import {
  ProviderClaimForm,
  ProviderClaimResubmissionForm,
} from "@/modules/providers/claim/components/claim-form";
import { getCurrentProviderClaims } from "@/modules/providers/claim/server";
import { parseProviderClaimProviderId } from "@/modules/providers/claim/types";
import { ProviderShell } from "@/components/shared/provider-shell";

export default async function ProviderClaimsPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims) {
    const provider = parseProviderClaimProviderId(
      (await searchParams).provider,
    );
    const next = provider
      ? `/account/provider-claims?provider=${encodeURIComponent(provider)}`
      : "/account/provider-claims";
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath(next, "/account"))}`,
    );
  }
  const { locale, messages } = await getRequestMessages();
  const providerId = parseProviderClaimProviderId(
    (await searchParams).provider,
  );
  const provider = providerId ? await getPublicProviderById(providerId) : null;
  const currentClaims = await getCurrentProviderClaims();
  const claimProviders = await Promise.all(
    currentClaims.claims.map(async (claim) => ({
      claim,
      provider: await getPublicProviderById(claim.provider_id),
    })),
  );

  return (
    <ProviderShell locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-4xl space-y-8"
        aria-labelledby="provider-claims-title"
      >
        <Link className="text-sm underline" href="/account">
          {messages.backToAccount}
        </Link>
        <div className="space-y-2">
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.homeEyebrow}
          </p>
          <h1
            className="mt-3 text-4xl font-medium sm:text-6xl"
            id="provider-claims-title"
          >
            {messages.providerClaims}
          </h1>
          <p className="text-muted">{messages.providerClaimsDescription}</p>
        </div>
        {provider?.status === "found" && provider.provider ? (
          <div className="border-border bg-surface space-y-4 rounded-2xl border p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-semibold">{provider.provider.name}</h2>
            <ProviderClaimForm
              messages={messages}
              providerId={provider.provider.id}
            />
          </div>
        ) : providerId ? (
          <p className="text-danger" role="alert">
            {messages.providerClaimUnavailable}
          </p>
        ) : null}
        <section
          aria-labelledby="provider-claims-history-title"
          className="space-y-3"
        >
          <h2
            className="text-xl font-semibold"
            id="provider-claims-history-title"
          >
            {messages.providerClaimsHistory}
          </h2>
          {currentClaims.error ? (
            <p className="text-danger" role="alert">
              {messages.providerClaimsLoadError}
            </p>
          ) : claimProviders.length === 0 ? (
            <p className="text-muted">{messages.providerClaimsEmpty}</p>
          ) : (
            <ul
              className="space-y-3"
              aria-label={messages.providerClaimsHistory}
            >
              {claimProviders.map(({ claim, provider: claimProvider }) => (
                <li
                  className="border-border bg-surface rounded-xl border p-4"
                  key={claim.id}
                >
                  {claimProvider?.status === "found" &&
                  claimProvider.provider ? (
                    <Link
                      className="font-medium underline"
                      href={`/providers/${claimProvider.provider.slug}`}
                    >
                      {claimProvider.provider.name}
                    </Link>
                  ) : (
                    <span>{messages.providerClaimUnavailable}</span>
                  )}
                  <p className="text-muted mt-3 inline-flex rounded-full bg-[#fff3d8] px-3 py-1 text-sm">
                    {claim.status === "approved"
                      ? messages.providerClaimApproved
                      : claim.status === "rejected"
                        ? messages.providerClaimRejected
                        : claim.status === "under_review"
                          ? messages.providerClaimUnderReview
                          : claim.status === "needs_information"
                            ? messages.providerClaimNeedsInformation
                            : messages.providerClaimPending}
                  </p>
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer underline">
                      {messages.providerClaimTimeline}
                    </summary>
                    <ol className="text-muted mt-2 list-inside list-disc space-y-1">
                      <li>{new Date(claim.created_at).toLocaleString()}</li>
                      {claim.updated_at !== claim.created_at ? (
                        <li>{new Date(claim.updated_at).toLocaleString()}</li>
                      ) : null}
                      {claim.decision_reason ? (
                        <li>
                          {messages.providerClaimDecisionReason}:{" "}
                          {claim.decision_reason}
                        </li>
                      ) : null}
                    </ol>
                  </details>
                  {claim.status === "needs_information" ? (
                    <ProviderClaimResubmissionForm
                      claimId={claim.id}
                      declaration={claim.relationship_declaration}
                      messages={messages}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </ProviderShell>
  );
}
