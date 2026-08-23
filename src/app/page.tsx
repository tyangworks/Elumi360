import Link from "next/link";
import type { Metadata } from "next";
import { appConfig } from "@/config/app";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getPublicActivityCategories } from "@/modules/taxonomy/server";
import {
  getDiscoveryPrograms,
  getDiscoveryResults,
} from "@/modules/discovery/server";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return { title: appConfig.APP_NAME, description: messages.tagline };
}

export default async function HomePage() {
  const { locale, messages } = await getRequestMessages();
  const [discovery, programs, categories] = await Promise.all([
    getDiscoveryResults().catch(() => ({
      cards: [],
      filters: { categories: [], localities: [] },
      page: 1,
      hasNextPage: false,
      error: true,
    })),
    getDiscoveryPrograms().catch(() => ({ programs: [], error: true })),
    getPublicActivityCategories().catch(() => ({ records: [], error: true })),
  ]);
  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-12 py-8 sm:py-16"
        aria-labelledby="page-title"
      >
        <div className="grid items-end gap-12 lg:grid-cols-[1.35fr_0.65fr] lg:gap-20">
          <div>
            <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
              {messages.homeEyebrow}
            </p>
            <h1
              id="page-title"
              className="mt-6 max-w-3xl text-5xl leading-[0.98] font-medium sm:text-7xl"
            >
              {messages.homeTitle}
            </h1>
            <p className="text-muted mt-6 max-w-2xl text-lg leading-8">
              {messages.homeDescription}
            </p>
            <form
              action="/discover"
              method="get"
              className="border-border bg-surface mt-8 flex max-w-2xl flex-wrap gap-2 rounded-xl border p-2 shadow-lg shadow-[#17312f0d] sm:flex-nowrap sm:items-center sm:pl-4"
            >
              <span className="text-accent px-2 text-xl" aria-hidden="true">
                ⌕
              </span>
              <label className="sr-only" htmlFor="home-search">
                {messages.providerSearchLabel}
              </label>
              <input
                id="home-search"
                name="q"
                maxLength={80}
                placeholder={messages.providerSearchPlaceholder}
                className="min-h-11 min-w-0 flex-1 border-0 bg-transparent px-2 outline-none"
              />
              <button
                type="submit"
                className="bg-accent hover:bg-accent-strong min-h-11 w-full rounded-lg px-5 font-bold text-white sm:w-auto"
              >
                {messages.providerSearchAction}
              </button>
            </form>
            <p className="text-muted mt-3 text-xs">
              {messages.homeBrowseHint} ·{" "}
              <Link className="text-accent underline" href="/discover">
                {messages.homeExploreAction}
              </Link>
            </p>
          </div>
          <aside className="border-border border-t border-l-0 pt-6 text-sm leading-6 lg:border-t-0 lg:border-l lg:pt-3 lg:pl-8">
            <strong className="text-foreground block">
              {messages.discoverActivities}
            </strong>
            <p className="text-muted mt-3">
              {messages.discoverActivitiesDescription}
            </p>
            <Link
              className="text-accent mt-4 inline-flex font-bold underline"
              href="/discover"
            >
              {messages.homeExploreAction} →
            </Link>
          </aside>
        </div>
        <section aria-labelledby="home-categories-title" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="home-categories-title" className="text-2xl font-semibold">
              {messages.discoverCategoryBrowse}
            </h2>
            <Link className="text-accent underline" href="/categories">
              {messages.browseByCategory}
            </Link>
          </div>
          {categories.error ? (
            <p className="text-danger" role="alert">
              {messages.categoryError}
            </p>
          ) : categories.records.length === 0 ? (
            <p className="text-muted">{messages.categoryEmpty}</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {categories.records.slice(0, 8).map((category) => (
                <Link
                  key={category.id}
                  className="border-border bg-surface shrink-0 rounded-full border px-4 py-2 text-sm"
                  href={`/discover?category=${encodeURIComponent(category.slug)}`}
                >
                  {locale === "zh" ? category.name_zh : category.name_en}
                </Link>
              ))}
            </div>
          )}
        </section>
        <section aria-labelledby="home-results-title" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="home-results-title" className="text-2xl font-semibold">
              {messages.providers}
            </h2>
            <Link className="text-accent underline" href="/discover">
              {messages.providerExploreAction}
            </Link>
          </div>
          {discovery.error || programs.error ? (
            <p className="text-danger" role="alert">
              {messages.providerDirectoryError}
            </p>
          ) : discovery && discovery.cards.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {discovery.cards.slice(0, 3).map((card) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className="border-border bg-surface flex h-full flex-col rounded-2xl border p-5 shadow-sm"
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
                  <span className="text-accent mt-auto pt-5 text-sm font-bold">
                    {messages.providerExploreAction} →
                  </span>
                </Link>
              ))}
            </div>
          ) : programs.programs.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {programs.programs.slice(0, 3).map((program) => (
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
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted">{messages.providerDirectoryEmpty}</p>
          )}
        </section>
        <aside
          className="bg-surface-muted rounded-2xl p-6 sm:p-8"
          aria-labelledby="home-provider-title"
        >
          <h2 id="home-provider-title" className="text-2xl font-semibold">
            {messages.homeClaimDescription}
          </h2>
          <Link
            className="text-accent mt-4 inline-flex font-bold underline"
            href="/for-providers"
          >
            {messages.forProviders} →
          </Link>
        </aside>
      </section>
    </AppShell>
  );
}
