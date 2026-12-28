import { getVerifiedAuthClaims } from "@/modules/auth/server";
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
import {
  localizedProviderCategory,
  localizedProviderDescription,
  localizedProviderName,
} from "@/modules/providers/types";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return {
    title: `${messages.providerDirectory} | Elumi360`,
    description: messages.providerDirectoryDescription,
  };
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

function filterHref(search: string, category: string, locality: string) {
  return pageHref(search, 1, category, locality);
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
    <AppShell
      authenticated={!!(await getVerifiedAuthClaims().catch(() => null))}
      locale={locale}
      messages={messages}
    >
      <section
        className="mx-auto w-full max-w-6xl space-y-8"
        aria-labelledby="providers-title"
      >
        <header className="space-y-3">
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.homeEyebrow}
          </p>
          <h1
            id="providers-title"
            className="mt-3 text-4xl font-medium sm:text-6xl"
          >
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
        {!result.error ? (
          <div className="border-border flex flex-wrap items-center justify-between gap-3 border-y py-4">
            <p
              aria-label={messages.providerResults}
              className="text-muted text-sm"
            >
              <strong className="text-foreground">
                {result.providers.length}
              </strong>{" "}
              {messages.providerCountSuffix}
            </p>
            <div
              className="flex flex-wrap gap-2 text-xs"
              aria-label={messages.providerActiveFilters}
            >
              {params.search ? (
                <Link
                  className="border-accent bg-surface-muted text-accent rounded-full border px-3 py-1"
                  href={filterHref(
                    "",
                    params.category ?? "",
                    params.locality ?? "",
                  )}
                >
                  {params.search} ×
                </Link>
              ) : null}
              {params.category ? (
                <Link
                  className="border-accent bg-surface-muted text-accent rounded-full border px-3 py-1"
                  href={filterHref(
                    params.search ?? "",
                    "",
                    params.locality ?? "",
                  )}
                >
                  {params.category} ×
                </Link>
              ) : null}
              {params.locality ? (
                <Link
                  className="border-accent bg-surface-muted text-accent rounded-full border px-3 py-1"
                  href={filterHref(
                    params.search ?? "",
                    params.category ?? "",
                    "",
                  )}
                >
                  {params.locality} ×
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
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
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-label={messages.providers}
          >
            {result.providers.map((provider) => (
              <Link
                key={provider.id}
                href={`/providers/${provider.slug}`}
                className="border-border bg-surface group flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="bg-surface-muted text-accent flex h-24 items-start justify-between p-4">
                  {provider.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className="h-14 w-14 rounded-lg object-cover"
                      src={provider.logo_url}
                      alt=""
                    />
                  ) : (
                    <span className="text-4xl" aria-hidden="true">
                      ◎
                    </span>
                  )}
                  <span className="border-border rounded-full border bg-white/70 px-2 py-1 text-[10px]">
                    {localizedProviderCategory(provider, locale) ??
                      messages.providers}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-xl font-medium">
                    {localizedProviderName(provider, locale)}
                  </h2>
                  {provider.alternate_name ? (
                    <p className="text-muted mt-1 text-xs">
                      {messages.providerAlternateName}:{" "}
                      {provider.alternate_name}
                    </p>
                  ) : null}
                  <div className="text-muted mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {localizedProviderCategory(provider, locale) ? (
                      <span>{localizedProviderCategory(provider, locale)}</span>
                    ) : null}
                    {provider.locality ? (
                      <span>{provider.locality}</span>
                    ) : null}
                  </div>
                  {localizedProviderDescription(provider, locale) ? (
                    <p className="text-muted mt-4 line-clamp-3 text-sm leading-6">
                      {localizedProviderDescription(provider, locale)}
                    </p>
                  ) : null}
                  <span className="text-accent border-border mt-auto border-t pt-5 text-sm font-bold group-hover:underline">
                    {messages.providerExploreAction} →
                  </span>
                </div>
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
