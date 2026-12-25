import Link from "next/link";
import type { Metadata } from "next";

import { AppShell } from "@/components/shared/app-shell";
import { EmptyState, ErrorState } from "@/components/shared/status";
import { Input } from "@/components/ui/input";
import { getRequestMessages } from "@/lib/i18n/server";
import { getPublicActivityCategories } from "@/modules/taxonomy/server";
import {
  getDiscoveryPrograms,
  getDiscoveryResults,
} from "@/modules/discovery/server";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return {
    title: `${messages.discoverActivities} | Elumi360`,
    description: messages.discoverActivitiesDescription,
  };
}

type SearchParams = {
  q?: string | string[];
  page?: string | string[];
  category?: string | string[];
  locality?: string | string[];
};

function queryValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function href(params: SearchParams, page?: number) {
  const query = new URLSearchParams();
  for (const key of ["q", "category", "locality"] as const) {
    const value = queryValue(params[key]);
    if (value) query.set(key, value);
  }
  if (page && page > 1) query.set("page", String(page));
  const serialized = query.toString();
  return serialized ? `/discover?${serialized}` : "/discover";
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { locale, messages } = await getRequestMessages();
  const params = await searchParams;
  const [discovery, programs, categories] = await Promise.all([
    getDiscoveryResults(
      queryValue(params.q),
      queryValue(params.page),
      queryValue(params.category),
      queryValue(params.locality),
    ),
    getDiscoveryPrograms(
      queryValue(params.q),
      queryValue(params.category),
      queryValue(params.locality),
      queryValue(params.page),
    ),
    getPublicActivityCategories(),
  ]);
  const page = discovery.page;

  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-6xl space-y-10"
        aria-labelledby="discover-title"
      >
        <header className="space-y-4">
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.homeEyebrow}
          </p>
          <h1 id="discover-title" className="text-4xl font-medium sm:text-6xl">
            {messages.discoverActivities}
          </h1>
          <p className="text-muted max-w-2xl text-lg leading-7">
            {messages.discoverActivitiesDescription}
          </p>
        </header>

        <section
          className="border-border bg-surface rounded-2xl border p-5"
          aria-labelledby="discover-search-title"
        >
          <h2 id="discover-search-title" className="sr-only">
            {messages.discoverLocalDiscovery}
          </h2>
          <form
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-end"
          >
            <div>
              <label
                className="text-muted mb-1 block text-sm"
                htmlFor="discover-search"
              >
                {messages.providerSearchLabel}
              </label>
              <Input
                id="discover-search"
                name="q"
                defaultValue={queryValue(params.q)}
                placeholder={messages.providerSearchPlaceholder}
                maxLength={80}
              />
            </div>
            <div>
              <label
                className="text-muted mb-1 block text-sm"
                htmlFor="discover-category"
              >
                {messages.providerCategory}
              </label>
              <select
                id="discover-category"
                name="category"
                defaultValue={queryValue(params.category) ?? ""}
                className="border-border bg-surface min-h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="">{messages.providerCategory}</option>
                {discovery.filters.categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="text-muted mb-1 block text-sm"
                htmlFor="discover-locality"
              >
                {messages.providerLocality}
              </label>
              <select
                id="discover-locality"
                name="locality"
                defaultValue={queryValue(params.locality) ?? ""}
                className="border-border bg-surface min-h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="">{messages.providerLocality}</option>
                {discovery.filters.localities.map((locality) => (
                  <option key={locality} value={locality}>
                    {locality}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="bg-accent text-background min-h-10 rounded-md px-4 py-2 font-semibold"
              type="submit"
            >
              {messages.discoverSearchAction}
            </button>
          </form>
          <p className="text-muted mt-3 text-sm">
            {messages.discoverLocalDiscoveryDescription}
          </p>
        </section>

        <section
          aria-labelledby="discover-programs-title"
          className="space-y-5"
        >
          <h2 id="discover-programs-title" className="text-2xl font-semibold">
            {locale === "zh" ? "课程" : "Programs"}
          </h2>
          {programs.error ? (
            <ErrorState
              title={messages.providerDirectoryError}
              messages={messages}
            />
          ) : programs.programs.length === 0 ? (
            <p className="text-muted">
              {locale === "zh"
                ? "暂无匹配的已发布课程。"
                : "No matching published programs yet."}
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {programs.programs.map((program) => (
                <Link
                  key={program.id}
                  href={program.href}
                  className="border-border bg-surface rounded-2xl border p-5"
                >
                  <p className="text-accent text-sm">
                    {locale === "zh" ? program.categoryZh : program.categoryEn}
                  </p>
                  <h3 className="mt-2 text-xl font-medium">
                    {locale === "zh" ? program.titleZh : program.titleEn}
                  </h3>
                  {program.locality ? (
                    <p className="text-muted mt-2 text-sm">
                      {program.locality}
                    </p>
                  ) : null}
                  <p className="text-muted mt-3 text-sm">
                    {locale === "zh"
                      ? (program.descriptionZh ?? program.descriptionEn)
                      : program.descriptionEn}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section
          aria-labelledby="discover-categories-title"
          className="space-y-4"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="discover-categories-title"
              className="text-2xl font-semibold"
            >
              {messages.discoverCategoryBrowse}
            </h2>
            <Link className="text-accent underline" href="/categories">
              {messages.browseByCategory}
            </Link>
          </div>
          {categories.error ? (
            <ErrorState title={messages.categoryError} messages={messages} />
          ) : (
            <div
              className="flex gap-2 overflow-x-auto pb-2"
              aria-label={messages.browseByCategory}
            >
              {categories.records.slice(0, 8).map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}`}
                  className="border-border bg-surface shrink-0 rounded-full border px-4 py-2 text-sm"
                >
                  {locale === "zh" ? category.name_zh : category.name_en}
                </Link>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="discover-results-title" className="space-y-5">
          <h2 id="discover-results-title" className="text-2xl font-semibold">
            {messages.providers}
          </h2>
          {discovery.error ? (
            <ErrorState
              title={messages.providerDirectoryError}
              messages={messages}
            />
          ) : discovery.cards.length === 0 ? (
            <EmptyState
              title={messages.providerDirectoryEmpty}
              description={messages.discoverActivitiesDescription}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {discovery.cards.map((card) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className="border-border bg-surface group flex h-full flex-col rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <p className="text-accent text-sm">
                    {locale === "zh"
                      ? (card.categoryZh ?? messages.providers)
                      : (card.categoryEn ?? messages.providers)}
                  </p>
                  <h3 className="mt-2 text-xl font-medium">
                    {locale === "zh"
                      ? (card.titleZh ?? card.titleEn)
                      : card.titleEn}
                  </h3>
                  {card.locality ? (
                    <p className="text-muted mt-2 text-sm">{card.locality}</p>
                  ) : null}
                  {(
                    locale === "zh"
                      ? (card.descriptionZh ?? card.descriptionEn)
                      : card.descriptionEn
                  ) ? (
                    <p className="text-muted mt-3 line-clamp-3 text-sm leading-6">
                      {locale === "zh"
                        ? (card.descriptionZh ?? card.descriptionEn)
                        : card.descriptionEn}
                    </p>
                  ) : null}
                  <span className="text-accent mt-auto pt-5 text-sm font-bold group-hover:underline">
                    {messages.providerExploreAction} →
                  </span>
                </Link>
              ))}
            </div>
          )}
          {!discovery.error && (page > 1 || discovery.hasNextPage) ? (
            <nav className="flex justify-between" aria-label="Pagination">
              {page > 1 ? (
                <Link className="underline" href={href(params, page - 1)}>
                  {messages.providerPrevious}
                </Link>
              ) : (
                <span />
              )}
              {discovery.hasNextPage ? (
                <Link className="underline" href={href(params, page + 1)}>
                  {messages.providerNext}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>

        <aside
          className="bg-surface-muted rounded-2xl p-6 sm:p-8"
          aria-labelledby="discover-provider-cta-title"
        >
          <h2
            id="discover-provider-cta-title"
            className="text-2xl font-semibold"
          >
            {messages.discoverProvidersCta}
          </h2>
          <p className="text-muted mt-2 max-w-2xl">
            {messages.discoverProvidersCtaDescription}
          </p>
          <Link
            className="text-accent mt-4 inline-flex font-bold underline"
            href="/for-providers"
          >
            {messages.discoverProvidersCtaAction} →
          </Link>
        </aside>
      </section>
    </AppShell>
  );
}
