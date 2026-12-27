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
  const { messages } = await getRequestMessages();
  const providerId = parseProviderClaimProviderId(
    (await searchParams).provider,
  );
  const provider = providerId ? await getPublicProviderById(providerId) : null;
  const currentClaims = await getCurrentProviderClaims();
  const activeClaim = currentClaims.claims.find(
    (c) =>
      c.provider_id === providerId &&
      ["pending", "under_review", "needs_information", "approved"].includes(
        c.status,
      ),
  );
  const claimProviders = await Promise.all(
    currentClaims.claims.map(async (claim) => ({
      claim,
      provider: await getPublicProviderById(claim.provider_id),
    })),
  );

  return (
    <section className="space-y-6" aria-labelledby="provider-claims-title">
      <div className="dashboard-card space-y-2 p-6">
        <span className="status-pill status-pill-neutral">
          {messages.homeEyebrow}
        </span>
        <h1
          className="text-2xl font-bold sm:text-3xl"
          id="provider-claims-title"
        >
          {messages.providerClaims}
        </h1>
        <p className="text-muted text-sm">
          {messages.providerClaimsDescription}
        </p>
      </div>

      {!providerId ? (
        <div className="flex flex-wrap gap-4">
          <Link className="text-accent underline" href="/providers">
            {messages.providerPortalClaimExisting}
          </Link>
          <Link className="text-accent underline" href="/provider/create">
            {messages.providerPortalCreate}
          </Link>
        </div>
      ) : currentClaims.error ? null : activeClaim ? (
        <Link
          className="text-accent block underline"
          href={"#claim-" + activeClaim.id}
        >
          {messages.providerClaimsHistory} →
        </Link>
      ) : provider?.status === "found" && provider.provider ? (
        <div className="dashboard-card space-y-4 p-6">
          <h2 className="text-xl font-bold">{provider.provider.name}</h2>
          <ProviderClaimForm
            messages={messages}
            providerId={provider.provider.id}
          />
        </div>
      ) : providerId ? (
        <p className="text-danger text-sm" role="alert">
          {messages.providerClaimUnavailable}
        </p>
      ) : null}

      <section
        aria-labelledby="provider-claims-history-title"
        className="space-y-3"
      >
        <h2 className="text-lg font-bold" id="provider-claims-history-title">
          {messages.providerClaimsHistory}
        </h2>
        {currentClaims.error ? (
          <p className="text-danger text-sm" role="alert">
            {messages.providerClaimsLoadError}
          </p>
        ) : claimProviders.length === 0 ? (
          <p className="dashboard-card text-muted p-6 text-sm">
            {messages.providerClaimsEmpty}
          </p>
        ) : (
          <ul className="space-y-3" aria-label={messages.providerClaimsHistory}>
            {claimProviders.map(({ claim, provider: claimProvider }) => (
              <li
                id={"claim-" + claim.id}
                className="dashboard-card scroll-mt-24 space-y-3 p-5"
                key={claim.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {claimProvider?.status === "found" &&
                  claimProvider.provider ? (
                    <Link
                      className="text-accent font-bold hover:underline"
                      href={`/providers/${claimProvider.provider.slug}`}
                    >
                      {claimProvider.provider.name}
                    </Link>
                  ) : (
                    <span className="font-semibold">
                      {messages.providerClaimUnavailable}
                    </span>
                  )}
                  <span
                    className={`status-pill ${
                      claim.status === "approved"
                        ? "status-pill-success"
                        : "status-pill-warning"
                    }`}
                  >
                    {claim.status === "approved"
                      ? messages.providerClaimApproved
                      : claim.status === "rejected"
                        ? messages.providerClaimRejected
                        : claim.status === "under_review"
                          ? messages.providerClaimUnderReview
                          : claim.status === "needs_information"
                            ? messages.providerClaimNeedsInformation
                            : claim.status === "withdrawn"
                              ? messages.providerClaimWithdrawn
                              : messages.providerClaimPending}
                  </span>
                </div>
                {claim.status === "approved" ? (
                  <Link className="text-accent underline" href="/provider">
                    {messages.providerPortal} →
                  </Link>
                ) : null}
                <details
                  open={
                    claim.status === "needs_information" ||
                    claim.status === "rejected"
                  }
                  className="text-sm"
                >
                  <summary className="text-muted hover:text-foreground cursor-pointer">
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
  );
}
