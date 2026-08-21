import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/shared/app-shell";
import { ErrorState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { signInPath } from "@/modules/auth/redirects";
import { getPublicProviderBySlug } from "@/modules/providers/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  const result = await getPublicProviderBySlug((await params).slug);
  return {
    title:
      result.status === "found"
        ? `${result.provider.name} | Elumi360`
        : result.status === "not_found"
          ? messages.providerNotFound
          : messages.pageLoadError,
  };
}

export default async function ProviderDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { locale, messages } = await getRequestMessages();
  const result = await getPublicProviderBySlug((await params).slug);
  if (result.status === "not_found") notFound();

  if (result.status === "error") {
    return (
      <AppShell locale={locale} messages={messages}>
        <section
          className="mx-auto w-full max-w-2xl"
          aria-labelledby="provider-error-title"
        >
          <ErrorState title={messages.pageLoadError} messages={messages} />
        </section>
      </AppShell>
    );
  }

  const provider = result.provider;
  const claims = await getVerifiedAuthClaims();

  return (
    <AppShell locale={locale} messages={messages}>
      <article
        className="mx-auto w-full max-w-5xl space-y-6"
        aria-labelledby="provider-title"
      >
        <Link className="underline" href="/providers">
          {messages.providerBackToDirectory}
        </Link>
        <div className="border-border bg-surface rounded-2xl border shadow-sm">
          <div className="bg-surface-muted text-accent flex h-32 items-start justify-between rounded-t-2xl p-6">
            <span className="text-5xl" aria-hidden="true">
              ◎
            </span>
            <span className="border-border rounded-full border bg-white/70 px-3 py-1 text-xs">
              {provider.category ?? messages.providers}
            </span>
          </div>
          <div className="p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-start">
              <div>
                <h1
                  id="provider-title"
                  className="text-3xl font-bold sm:text-4xl"
                >
                  {provider.name}
                </h1>
                <div className="text-muted mt-4 flex flex-wrap gap-3 text-sm">
                  {provider.category ? <span>{provider.category}</span> : null}
                  {provider.locality ? <span>{provider.locality}</span> : null}
                </div>
                {provider.description ? (
                  <section
                    className="mt-8 space-y-2"
                    aria-labelledby="provider-description"
                  >
                    <h2
                      id="provider-description"
                      className="text-lg font-semibold"
                    >
                      {messages.providerDescription}
                    </h2>
                    <p className="text-muted leading-7">
                      {provider.description}
                    </p>
                  </section>
                ) : null}
                {provider.website_url ? (
                  <a
                    className="text-accent mt-6 inline-flex font-semibold underline"
                    href={provider.website_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {messages.providerWebsite} ↗
                  </a>
                ) : null}
                <div className="bg-surface-muted mt-8 rounded-xl border-l-4 border-[#e5b34f] p-4">
                  <h2 className="text-base font-semibold">
                    {messages.claimReviewedTitle}
                  </h2>
                  <p className="text-muted mt-2 text-sm leading-6">
                    {messages.claimReviewedDescription}
                  </p>
                  <ol className="text-muted mt-4 grid gap-2 text-xs sm:grid-cols-3">
                    <li>
                      <strong className="text-accent mr-1">01</strong>
                      {messages.claimStepFind}
                    </li>
                    <li>
                      <strong className="text-accent mr-1">02</strong>
                      {messages.claimStepSignIn}
                    </li>
                    <li>
                      <strong className="text-accent mr-1">03</strong>
                      {messages.claimStepReview}
                    </li>
                  </ol>
                </div>
              </div>
              <div className="lg:min-w-48">
                <Link
                  className="bg-accent hover:bg-accent-strong inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 py-2 text-sm font-semibold text-white"
                  href={
                    claims
                      ? `/account/provider-claims?provider=${provider.id}`
                      : signInPath(undefined, `/providers/${provider.slug}`)
                  }
                >
                  {messages.providerClaimAction}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    </AppShell>
  );
}
