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
  const name = locale === "zh" ? result.record.name_zh : result.record.name_en;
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
  const providersResult = await getPublicProvidersForActivityCategory(
    category.slug,
  );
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
            {locale === "zh" ? category.name_zh : category.name_en}
          </h1>
          <p className="text-muted mt-3">/{category.slug}</p>
        </header>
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
