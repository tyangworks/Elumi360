import { getDiscoveryPrograms } from "@/modules/discovery/server";
import { categoryLabel } from "@/modules/taxonomy/label";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/shared/app-shell";
import { ErrorState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import {
  getPublicActivityCategoryBySlug,
  getPublicProvidersForActivityCategory,
} from "@/modules/taxonomy/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { locale, messages } = await getRequestMessages();
  const result = await getPublicActivityCategoryBySlug((await params).slug);
  if (!result.record) {
    return { title: `${messages.categoryError} | Elumi360` };
  }
  const name = categoryLabel(result.record, locale);
  return {
    title: `${name} | ${messages.browseByCategory} | Elumi360`,
    description: `${messages.browseByCategoryDescription} ${name}.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { locale, messages } = await getRequestMessages();
  const result = await getPublicActivityCategoryBySlug((await params).slug);
  if (result.error)
    return (
      <AppShell
        authenticated={!!(await getVerifiedAuthClaims().catch(() => null))}
        locale={locale}
        messages={messages}
      >
        <ErrorState title={messages.categoryError} messages={messages} />
      </AppShell>
    );
  if (!result.record) notFound();
  const category = result.record;
  const [providersResult, programs] = await Promise.all([
    getPublicProvidersForActivityCategory(category.slug),
    getDiscoveryPrograms(undefined, category.slug),
  ]);
  return (
    <AppShell
      authenticated={!!(await getVerifiedAuthClaims().catch(() => null))}
      locale={locale}
      messages={messages}
    >
      <section
        className="mx-auto w-full max-w-5xl space-y-6"
        aria-labelledby="category-title"
      >
        <Link className="text-accent underline" href="/categories">
          {messages.categoryBrowseBack}
        </Link>
        <header className="border-border bg-surface rounded-2xl border p-6">
          <p className="text-muted text-sm">{messages.browseByCategory}</p>
          <h1 id="category-title" className="mt-2 text-4xl font-medium">
            {categoryLabel(category, locale)}
          </h1>
        </header>
        {programs.error ? (
          <ErrorState
            title={messages.providerDirectoryError}
            messages={messages}
          />
        ) : programs.programs.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">
              {locale === "zh"
                ? "课程"
                : locale === "fr"
                  ? "Activités"
                  : "Programs"}
            </h2>
            {programs.programs.map((program) => (
              <Link
                className="dashboard-card-hover block p-4"
                key={program.id}
                href={program.href}
              >
                {locale === "zh" ? program.titleZh : program.titleEn} ·{" "}
                {program.locality}
              </Link>
            ))}
          </section>
        ) : null}
        <h2 className="text-xl font-bold">{messages.providers}</h2>
        {providersResult.error ? (
          <ErrorState title={messages.categoryError} messages={messages} />
        ) : providersResult.providers.length === 0 ? (
          <p className="border-border bg-surface text-muted rounded-xl border p-6">
            {messages.categoryEmpty}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {providersResult.providers.map((provider) => (
              <Link
                key={provider.id}
                href={`/providers/${provider.slug}`}
                className="border-border bg-surface rounded-xl border p-5"
              >
                <h2 className="text-xl font-semibold">
                  {locale === "zh"
                    ? (provider.name_zh ?? provider.name)
                    : provider.name}
                </h2>
                {provider.locality ? (
                  <p className="text-muted mt-2 text-sm">{provider.locality}</p>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
