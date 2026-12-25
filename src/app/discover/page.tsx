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
  const isZh = locale === "zh";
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
  const hasFilters = Boolean(
    queryValue(params.q) || queryValue(params.category) || queryValue(params.locality),
  );

  return (
    <AppShell locale={locale} messages={messages}>
      <div className="space-y-8" aria-labelledby="discover-title">
        {/* Page Header + KPI Summary */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="status-pill status-pill-success">
              {messages.homeEyebrow}
            </span>
            <h1 id="discover-title" className="text-3xl font-bold sm:text-4xl">
              {messages.discoverActivities}
            </h1>
            <p className="text-muted max-w-2xl text-sm sm:text-base">
              {messages.discoverActivitiesDescription}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="kpi-card min-w-24 py-3">
              <p className="text-muted text-[11px] font-semibold uppercase">
                {isZh ? "课程" : "Programs"}
              </p>
              <p className="tabular-nums text-xl font-bold">
                {programs.programs.length}
              </p>
            </div>
            <div className="kpi-card min-w-24 py-3">
              <p className="text-muted text-[11px] font-semibold uppercase">
                {isZh ? "机构" : "Providers"}
              </p>
              <p className="tabular-nums text-xl font-bold">
                {discovery.cards.length}
              </p>
            </div>
          </div>
        </header>

        {/* Dashboard Filter Toolbar */}
        <section
          className="dashboard-card p-4 sm:p-5"
          aria-labelledby="discover-search-title"
        >
          <h2 id="discover-search-title" className="sr-only">
            {messages.discoverLocalDiscovery}
          </h2>
          <form
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto] lg:items-end"
          >
            <div>
              <label
                className="text-muted mb-1 block text-xs font-semibold uppercase"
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
                className="text-muted mb-1 block text-xs font-semibold uppercase"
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
                <option value="">{isZh ? "全部分类" : "All categories"}</option>
                {discovery.filters.categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="text-muted mb-1 block text-xs font-semibold uppercase"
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
                <option value="">{isZh ? "全部地区" : "All areas"}</option>
                {discovery.filters.localities.map((locality) => (
                  <option key={locality} value={locality}>
                    {locality}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                className="bg-accent hover:bg-accent-strong min-h-10 flex-1 rounded-lg px-5 text-sm font-semibold text-white shadow-sm sm:flex-none"
                type="submit"
              >
                {messages.discoverSearchAction}
              </button>
              {hasFilters ? (
                <Link
                  href="/discover"
                  className="border-border bg-surface text-muted hover:text-foreground inline-flex min-h-10 items-center rounded-lg border px-3 text-sm font-medium"
                >
                  {isZh ? "清除" : "Reset"}
                </Link>
              ) : null}
            </div>
          </form>
        </section>

        {/* Category Quick Pills */}
        {!categories.error && categories.records.length > 0 ? (
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            aria-label={messages.browseByCategory}
          >
            {categories.records.slice(0, 8).map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="dashboard-card-hover shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold sm:text-sm"
              >
                {isZh ? category.name_zh : category.name_en}
              </Link>
            ))}
          </div>
        ) : null}

        {/* Programs Section */}
        <section aria-labelledby="discover-programs-title" className="space-y-4">
          <h2 id="discover-programs-title" className="text-xl font-bold">
            {isZh ? "课程" : "Programs"}
          </h2>
          {programs.error ? (
            <ErrorState title={messages.providerDirectoryError} messages={messages} />
          ) : programs.programs.length === 0 ? (
            <p className="dashboard-card text-muted p-6 text-sm">
              {isZh ? "暂无匹配的已发布课程。" : "No matching published programs yet."}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {programs.programs.map((program) => (
                <Link
                  key={program.id}
                  href={program.href}
                  className="dashboard-card-hover flex h-full flex-col p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="status-pill status-pill-success">
                      {isZh ? program.categoryZh : program.categoryEn}
                    </span>
                    {program.locality ? (
                      <span className="text-muted text-xs">{program.locality}</span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-lg font-bold">
                    {isZh ? program.titleZh : program.titleEn}
                  </h3>
                  <p className="text-muted mt-2 line-clamp-2 text-sm leading-6">
                    {isZh
                      ? (program.descriptionZh ?? program.descriptionEn)
                      : program.descriptionEn}
                  </p>
                  <span className="text-accent mt-auto pt-4 text-sm font-semibold">
                    {isZh ? "查看课程与报名 →" : "View & Enroll →"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Providers Section */}
        <section aria-labelledby="discover-results-title" className="space-y-4">
          <h2 id="discover-results-title" className="text-xl font-bold">
            {messages.providers}
          </h2>
          {discovery.error ? (
            <ErrorState title={messages.providerDirectoryError} messages={messages} />
          ) : discovery.cards.length === 0 ? (
            <EmptyState
              title={messages.providerDirectoryEmpty}
              description={messages.discoverActivitiesDescription}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {discovery.cards.map((card) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className="dashboard-card-hover flex h-full flex-col p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="status-pill status-pill-neutral">
                      {isZh
                        ? (card.categoryZh ?? messages.providers)
                        : (card.categoryEn ?? messages.providers)}
                    </span>
                    {card.locality ? (
                      <span className="text-muted text-xs">{card.locality}</span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-lg font-bold">
                    {isZh ? (card.titleZh ?? card.titleEn) : card.titleEn}
                  </h3>
                  {(
                    isZh
                      ? (card.descriptionZh ?? card.descriptionEn)
                      : card.descriptionEn
                  ) ? (
                    <p className="text-muted mt-2 line-clamp-2 text-sm leading-6">
                      {isZh
                        ? (card.descriptionZh ?? card.descriptionEn)
                        : card.descriptionEn}
                    </p>
                  ) : null}
                  <span className="text-accent mt-auto pt-4 text-sm font-semibold">
                    {messages.providerExploreAction} →
                  </span>
                </Link>
              ))}
            </div>
          )}

          {!discovery.error && (page > 1 || discovery.hasNextPage) ? (
            <nav className="flex justify-between pt-2" aria-label="Pagination">
              {page > 1 ? (
                <Link
                  className="dashboard-card px-4 py-2 text-sm font-semibold"
                  href={href(params, page - 1)}
                >
                  ← {messages.providerPrevious}
                </Link>
              ) : (
                <span />
              )}
              {discovery.hasNextPage ? (
                <Link
                  className="dashboard-card px-4 py-2 text-sm font-semibold"
                  href={href(params, page + 1)}
                >
                  {messages.providerNext} →
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
