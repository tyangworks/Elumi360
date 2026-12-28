import { ClaimProgress } from "@/modules/providers/components/onboarding";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { localizedProviderName } from "@/modules/providers/types";
import {
  getPublicProviders,
  getPublicProviderById,
} from "@/modules/providers/server";
import {
  ProviderClaimForm,
  ProviderClaimResubmissionForm,
} from "@/modules/providers/claim/components/claim-form";
import { getCurrentProviderClaims } from "@/modules/providers/claim/server";
import { parseProviderClaimProviderId } from "@/modules/providers/claim/types";

export default async function ProviderClaimsPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; q?: string; page?: string }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims) {
    const provider = parseProviderClaimProviderId(
      (await searchParams).provider,
    );
    const next = provider
      ? `/provider/claims?provider=${encodeURIComponent(provider)}`
      : "/provider/claims";
    redirect(
      `/provider/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath(next, "/account"))}`,
    );
  }
  const { locale, messages } = await getRequestMessages();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const providerId = parseProviderClaimProviderId(
    (await searchParams).provider,
  );
  const provider = providerId ? await getPublicProviderById(providerId) : null;
  const [currentClaims, results] = await Promise.all([
    getCurrentProviderClaims(),
    query && !providerId ? getPublicProviders(query, params.page) : null,
  ]);
  const pageLink = (page: number) =>
    "/provider/claims?q=" + encodeURIComponent(query) + "&page=" + page;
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
          Elumi360 Business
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
        <div className="dashboard-card space-y-4 p-5">
          <form
            action="/provider/claims"
            method="get"
            className="flex flex-wrap items-end gap-3"
          >
            <label className="grid flex-1 gap-2 text-sm font-semibold">
              {messages.providerPortalClaimExisting}
              <input
                className="border-border min-h-11 min-w-0 rounded-lg border px-3 font-normal"
                name="q"
                type="search"
                required
                maxLength={120}
                defaultValue={query}
                placeholder={messages.providerSearchPlaceholder}
              />
            </label>
            <button
              type="submit"
              className="bg-accent min-h-11 rounded-lg px-5 font-semibold text-white"
            >
              {messages.providerSearchAction}
            </button>
          </form>
          {results?.error ? (
            <p role="alert">{messages.providerDirectoryError}</p>
          ) : results ? (
            <>
              <ul className="divide-border divide-y">
                {results.providers.map((org) => (
                  <li
                    key={org.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <strong>{localizedProviderName(org, locale)}</strong>
                      <p className="text-muted text-sm">{org.locality}</p>
                    </div>
                    <Link
                      className="text-accent underline"
                      href={"/provider/claims?provider=" + org.id}
                    >
                      {messages.providerClaimAction} →
                    </Link>
                  </li>
                ))}
              </ul>
              {!results.providers.length ? (
                <p role="status">{messages.providerDirectoryEmpty}</p>
              ) : null}
              <div className="flex gap-4">
                {results.page > 1 ? (
                  <Link href={pageLink(results.page - 1)}>
                    {messages.providerPrevious}
                  </Link>
                ) : null}
                {results.hasNextPage ? (
                  <Link href={pageLink(results.page + 1)}>
                    {messages.providerNext}
                  </Link>
                ) : null}
              </div>
            </>
          ) : null}
          <Link
            className="text-accent inline-block underline"
            href="/provider/create"
          >
            {messages.providerPortalCreate} →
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
                <ClaimProgress claim={claim} locale={locale} />
                {claim.status === "approved" ? (
                  <Link
                    className="text-accent underline"
                    href={"/provider?provider=" + claim.provider_id}
                  >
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
                    <li>
                      {locale === "zh"
                        ? "提交时间"
                        : locale === "fr"
                          ? "Envoi"
                          : "Submitted"}{" "}
                      · {new Date(claim.created_at).toLocaleString(locale)}
                    </li>
                    {claim.updated_at !== claim.created_at ? (
                      <li>
                        {locale === "zh"
                          ? "最近更新"
                          : locale === "fr"
                            ? "Mise à jour"
                            : "Updated"}{" "}
                        · {new Date(claim.updated_at).toLocaleString(locale)}
                      </li>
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
