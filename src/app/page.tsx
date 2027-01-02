import { categoryLabel } from "@/modules/taxonomy/label";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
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
  const isZh = locale === "zh";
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
    <AppShell
      authenticated={!!(await getVerifiedAuthClaims().catch(() => null))}
      locale={locale}
      messages={messages}
    >
      <div className="space-y-12 sm:space-y-16">
        {/* Hero Dashboard Card */}
        <section
          className="dashboard-card relative overflow-hidden p-6 sm:p-10 lg:p-12"
          aria-labelledby="page-title"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_0.6fr]">
            <div>
              <span className="status-pill status-pill-success">
                {messages.homeEyebrow}
              </span>
              <h1
                id="page-title"
                className="text-foreground mt-5 max-w-2xl text-3xl leading-tight font-bold sm:text-5xl lg:text-[3.25rem]"
              >
                {messages.homeTitle}
              </h1>
              <p className="text-muted mt-4 max-w-xl text-base leading-7 sm:text-lg">
                {messages.homeDescription}
              </p>
              <form
                action="/discover"
                method="get"
                className="border-border bg-background mt-7 flex max-w-xl flex-wrap gap-2 rounded-xl border p-1.5 sm:flex-nowrap sm:items-center sm:pl-3"
              >
                <label className="sr-only" htmlFor="home-search">
                  {messages.providerSearchLabel}
                </label>
                <input
                  id="home-search"
                  name="q"
                  maxLength={80}
                  placeholder={messages.providerSearchPlaceholder}
                  className="text-foreground min-h-11 min-w-0 flex-1 border-0 bg-transparent px-2 text-sm outline-none sm:text-base"
                />
                <button
                  type="submit"
                  className="bg-accent hover:bg-accent-strong min-h-11 w-full rounded-lg px-5 text-sm font-semibold text-white shadow-sm sm:w-auto"
                >
                  {messages.providerSearchAction}
                </button>
              </form>
              <div className="text-muted mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
                <span>{messages.homeBrowseHint}</span>
                <Link
                  className="text-accent font-semibold hover:underline"
                  href="/discover"
                >
                  {messages.homeExploreAction}
                </Link>
              </div>
            </div>

            {/* Live Marketplace KPI Snapshot */}
            <aside className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-surface-muted rounded-xl p-4">
                <p className="text-muted text-xs font-medium">
                  {isZh ? "活跃机构" : "Providers"}
                </p>
                <p className="text-foreground mt-1.5 text-2xl font-bold tabular-nums sm:text-3xl">
                  {discovery.error ? "—" : discovery.cards.length}
                </p>
              </div>
              <div className="bg-surface-muted rounded-xl p-4">
                <p className="text-muted text-xs font-medium">
                  {isZh ? "活动分类" : "Categories"}
                </p>
                <p className="text-foreground mt-1.5 text-2xl font-bold tabular-nums sm:text-3xl">
                  {categories.error ? "—" : categories.records.length}
                </p>
              </div>
              <div className="bg-surface-muted rounded-xl p-4">
                <p className="text-muted text-xs font-medium">
                  {isZh ? "已发布课程" : "Programs"}
                </p>
                <p className="text-foreground mt-1.5 text-2xl font-bold tabular-nums sm:text-3xl">
                  {programs.error ? "—" : programs.programs.length}
                </p>
              </div>
              <div className="bg-accent-soft rounded-xl p-4">
                <p className="text-accent text-xs font-medium">
                  {isZh ? "结算币种" : "Currency"}
                </p>
                <p className="text-accent mt-1.5 text-2xl font-bold sm:text-3xl">
                  CAD
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* Categories Bar */}
        <section aria-labelledby="home-categories-title" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="home-categories-title"
              className="text-xl font-bold sm:text-2xl"
            >
              {messages.discoverCategoryBrowse}
            </h2>
            <Link
              className="text-accent text-sm font-semibold hover:underline"
              href="/categories"
            >
              {messages.browseByCategory} →
            </Link>
          </div>
          {categories.error ? (
            <p className="text-danger text-sm" role="alert">
              {messages.categoryError}
            </p>
          ) : categories.records.length === 0 ? (
            <p className="text-muted text-sm">{messages.categoryEmpty}</p>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {categories.records.slice(0, 8).map((category) => (
                <Link
                  key={category.id}
                  className="dashboard-card-hover text-foreground shrink-0 rounded-full px-4 py-2 text-sm font-semibold"
                  href={`/discover?category=${encodeURIComponent(category.slug)}`}
                >
                  {categoryLabel(category, locale)}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Providers Grid */}
        <section aria-labelledby="home-results-title" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="home-results-title"
              className="text-xl font-bold sm:text-2xl"
            >
              {messages.providers}
            </h2>
            <Link
              className="text-accent text-sm font-semibold hover:underline"
              href="/discover"
            >
              {messages.providerExploreAction} →
            </Link>
          </div>
          {discovery.error || programs.error ? (
            <p className="text-danger text-sm" role="alert">
              {messages.providerDirectoryError}
            </p>
          ) : discovery.cards.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {discovery.cards.slice(0, 6).map((card) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className="dashboard-card-hover flex h-full flex-col p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="status-pill status-pill-neutral">
                      {isZh
                        ? (card.categoryZh ?? messages.providers)
                        : (card.categoryEn ?? messages.providers)}
                    </span>
                    {card.locality ? (
                      <span className="text-muted text-xs font-medium">
                        {card.locality}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-foreground mt-4 text-lg font-bold">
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
          ) : (
            <p className="text-muted text-sm">
              {messages.providerDirectoryEmpty}
            </p>
          )}
        </section>

        {/* Dual-sided Provider CTA Banner */}
        <aside
          className="dashboard-card flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8"
          aria-labelledby="home-provider-title"
        >
          <div className="space-y-2">
            <span className="status-pill status-pill-warning">
              {isZh ? "服务机构入驻" : "Provider Growth OS"}
            </span>
            <h2
              id="home-provider-title"
              className="text-xl font-bold sm:text-2xl"
            >
              {messages.homeClaimDescription}
            </h2>
            <p className="text-muted max-w-xl text-sm">
              {isZh
                ? "管理课程排期、名额容量、在线报名收款（Stripe Connect）与家长咨询。"
                : "Manage schedules, capacity, Stripe Connect payouts, team invites, and parent inquiries in one dashboard."}
            </p>
          </div>
          <Link
            className="bg-accent hover:bg-accent-strong inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg px-6 text-sm font-semibold text-white shadow-sm"
            href="/for-providers"
          >
            {messages.forProviders} →
          </Link>
        </aside>
      </div>
    </AppShell>
  );
}
