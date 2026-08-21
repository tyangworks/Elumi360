import Link from "next/link";
import type { Metadata } from "next";

import { EmptyState, ErrorState } from "@/components/shared/status";
import { AppShell } from "@/components/shared/app-shell";
import { Input } from "@/components/ui/input";
import { getRequestMessages } from "@/lib/i18n/server";
import { getPublicProviders } from "@/modules/providers/server";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return { title: `${messages.providerDirectory} | Elumi360` };
}

function pageHref(
  search: string,
  page: number,
  category: string,
  locality: string,
): string {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (category) params.set("category", category);
  if (locality) params.set("locality", locality);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/providers?${query}` : "/providers";
}

type ProviderSearchParams = {
  q?: string | string[];
  page?: string | string[];
  category?: string | string[];
  locality?: string | string[];
};

type NormalizedProviderSearchParams = {
  search?: string;
  page?: string;
  category?: string;
  locality?: string;
};

export function normalizeProviderSearchParams({
  q,
  page,
  category,
  locality,
}: ProviderSearchParams): NormalizedProviderSearchParams {
  return {
    search: typeof q === "string" ? q : undefined,
    page: typeof page === "string" ? page : undefined,
    category: typeof category === "string" ? category : undefined,
    locality: typeof locality === "string" ? locality : undefined,
  };
}

export default async function ProvidersPage({
  searchParams,
}: {
  searchParams: Promise<ProviderSearchParams>;
}) {
  const { locale, messages } = await getRequestMessages();
  const params = normalizeProviderSearchParams(await searchParams);
  const result = await getPublicProviders(
    params.search,
    params.page,
    params.category,
    params.locality,
  );

  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-4xl space-y-8"
        aria-labelledby="providers-title"
      >
        <header className="space-y-3">
          <h1 id="providers-title" className="text-3xl font-bold sm:text-4xl">
            {messages.providerDirectory}
          </h1>
          <p className="text-muted">{messages.providerDirectoryDescription}</p>
        </header>
        <form className="flex flex-col gap-3 sm:flex-row" method="get">
          <label className="sr-only" htmlFor="provider-search">
            {messages.providerSearchLabel}
          </label>
          <Input
            id="provider-search"
            name="q"
            defaultValue={params.search}
            placeholder={messages.providerSearchPlaceholder}
            maxLength={80}
          />
          <button
            className="bg-accent text-background rounded-md px-4 py-2 font-semibold"
            type="submit"
          >
            {messages.providerSearchAction}
          </button>
        </form>
        {result.error ? (
          <ErrorState
            title={messages.providerDirectoryError}
            messages={messages}
          />
        ) : result.providers.length === 0 ? (
          <EmptyState
            title={messages.providerDirectoryEmpty}
            description={messages.providerDirectoryDescription}
          />
        ) : (
          <div
            className="grid gap-4 sm:grid-cols-2"
            aria-label={messages.providers}
          >
            {result.providers.map((provider) => (
              <Link
                key={provider.id}
                href={`/providers/${provider.slug}`}
                className="border-border bg-surface rounded-xl border p-6 shadow-sm hover:-translate-y-0.5"
              >
                <h2 className="text-xl font-semibold">{provider.name}</h2>
                <p className="text-muted mt-2 text-sm">{provider.slug}</p>
              </Link>
            ))}
          </div>
        )}
        {!result.error && (result.page > 1 || result.hasNextPage) ? (
          <nav className="flex justify-between" aria-label="Pagination">
            {result.page > 1 ? (
              <Link
                className="underline"
                href={pageHref(
                  params.search?.trim() ?? "",
                  result.page - 1,
                  params.category?.trim() ?? "",
                  params.locality?.trim() ?? "",
                )}
              >
                {messages.providerPrevious}
              </Link>
            ) : (
              <span />
            )}
            {result.hasNextPage ? (
              <Link
                className="underline"
                href={pageHref(
                  params.search?.trim() ?? "",
                  result.page + 1,
                  params.category?.trim() ?? "",
                  params.locality?.trim() ?? "",
                )}
              >
                {messages.providerNext}
              </Link>
            ) : null}
          </nav>
        ) : null}
      </section>
    </AppShell>
  );
}
