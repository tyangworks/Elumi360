import Link from "next/link";
import type { Metadata } from "next";
import { appConfig } from "@/config/app";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return { title: appConfig.APP_NAME, description: messages.tagline };
}

export default async function HomePage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell locale={locale} messages={messages}>
      <section
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-12 py-8 sm:py-16"
        aria-labelledby="page-title"
      >
        <div className="grid items-end gap-12 lg:grid-cols-[1.35fr_0.65fr] lg:gap-20">
          <div>
            <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
              {messages.homeEyebrow}{" "}
              <span className="text-muted ml-3 font-normal tracking-normal normal-case">
                {messages.homeAlphaContext}
              </span>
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
              {messages.homeClaimDescription}
            </strong>
            <p className="text-muted mt-3">
              {messages.claimReviewedDescription}
            </p>
            <Link
              className="text-accent mt-4 inline-flex font-bold underline"
              href="/discover"
            >
              {messages.homeClaimAction} →
            </Link>
          </aside>
        </div>
        <div className="bg-surface-muted flex flex-col gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="text-accent text-xs font-bold tracking-[0.14em] uppercase">
              {messages.homeFutureConcept}
            </p>
            <h2 className="mt-2 text-2xl font-medium">{messages.tagline}</h2>
          </div>
          <p className="text-muted max-w-xl text-sm leading-6">
            {messages.providerFutureConcept}
          </p>
        </div>
      </section>
    </AppShell>
  );
}
