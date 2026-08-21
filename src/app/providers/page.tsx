import Link from "next/link";
import type { Metadata } from "next";

import { EmptyState, ErrorState } from "@/components/shared/status";
import { AppShell } from "@/components/shared/app-shell";
import { Input } from "@/components/ui/input";
import { getRequestMessages } from "@/lib/i18n/server";
import {
  getPublicProviderFilterOptions,
  getPublicProviders,
} from "@/modules/providers/server";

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
  const [result, filterOptions] = await Promise.all([
    getPublicProviders(
      params.search,
      params.page,
      params.category,
      params.locality,
    ),
    getPublicProviderFilterOptions(),
  ]);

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
        <form
          className="border-border bg-surface grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end"
          method="get"
        >
          <div>
            <label
              className="text-muted mb-1 block text-sm"
              htmlFor="provider-search"
            >
              {messages.providerSearchLabel}
            </label>
            <Input
              id="provider-search"
              name="q"
              defaultValue={params.search}
              placeholder={messages.providerSearchPlaceholder}
              maxLength={80}
            />
          </div>
          <div>
            <label
              className="text-muted mb-1 block text-sm"
              htmlFor="provider-category"
            >
              {messages.providerCategory}
            </label>
            <select
              id="provider-category"
              name="category"
              defaultValue={params.category ?? ""}
              className="border-border bg-surface min-h-10 w-full rounded-md border px-3 text-sm"
            >
              <option value="">{messages.providerCategory}</option>
              {filterOptions.categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="text-muted mb-1 block text-sm"
              htmlFor="provider-locality"
            >
              {messages.providerLocality}
            </label>
            <select
              id="provider-locality"
              name="locality"
              defaultValue={params.locality ?? ""}
              className="border-border bg-surface min-h-10 w-full rounded-md border px-3 text-sm"
            >
              <option value="">{messages.providerLocality}</option>
              {filterOptions.localities.map((locality) => (
                <option key={locality} value={locality}>
                  {locality}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 lg:flex-col">
            <button
              className="bg-accent text-background min-h-10 rounded-md px-4 py-2 font-semibold"
              type="submit"
            >
              {messages.providerApplyFilters}
            </button>
            <Link
              className="border-border inline-flex min-h-10 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium"
              href="/providers"
            >
              {messages.providerClearFilters}
            </Link>
          </div>
          {filterOptions.error ? (
            <p className="text-muted text-sm sm:col-span-2 lg:col-span-4">
              {messages.providerFiltersUnavailable}
            </p>
          ) : null}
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
                className="border-border bg-surface flex h-full flex-col rounded-xl border p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <h2 className="text-xl font-semibold">{provider.name}</h2>
                <div className="text-muted mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                  {provider.category ? <span>{provider.category}</span> : null}
                  {provider.locality ? <span>{provider.locality}</span> : null}
                </div>
                {provider.description ? (
                  <p className="text-muted mt-4 line-clamp-3 text-sm leading-6">
                    {provider.description}
                  </p>
                ) : null}
                <span className="text-accent mt-auto pt-6 text-sm font-semibold">
                  {messages.providerExploreAction} →
                </span>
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
