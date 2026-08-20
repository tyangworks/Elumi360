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
        className="mx-auto w-full max-w-2xl space-y-6"
        aria-labelledby="provider-title"
      >
        <Link className="underline" href="/providers">
          {messages.providerBackToDirectory}
        </Link>
        <div className="border-border bg-surface rounded-xl border p-6 shadow-sm">
          <h1 id="provider-title" className="text-3xl font-bold">
            {provider.name}
          </h1>
          <p className="text-muted mt-3">{provider.slug}</p>
          <Link
            className="bg-accent mt-6 inline-flex min-h-10 items-center rounded-md px-4 py-2 text-sm font-medium text-white"
            href={
              claims
                ? `/account/provider-claims?provider=${provider.id}`
                : signInPath(undefined, `/providers/${provider.slug}`)
            }
          >
            {messages.providerClaimAction}
          </Link>
        </div>
      </article>
    </AppShell>
  );
}
