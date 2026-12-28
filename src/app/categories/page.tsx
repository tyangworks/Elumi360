import { getVerifiedAuthClaims } from "@/modules/auth/server";
import Link from "next/link";
import type { Metadata } from "next";

import { AppShell } from "@/components/shared/app-shell";
import { EmptyState, ErrorState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import { getPublicActivityCategories } from "@/modules/taxonomy/server";

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  return {
    title: `${messages.browseByCategory} | Elumi360`,
    description: messages.browseByCategoryDescription,
  };
}

export default async function CategoriesPage() {
  const { locale, messages } = await getRequestMessages();
  const result = await getPublicActivityCategories();
  return (
    <AppShell
      authenticated={!!(await getVerifiedAuthClaims().catch(() => null))}
      locale={locale}
      messages={messages}
    >
      <section
        className="mx-auto w-full max-w-6xl space-y-8"
        aria-labelledby="categories-title"
      >
        <header className="space-y-3">
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.browseByCategory}
          </p>
          <h1
            id="categories-title"
            className="text-4xl font-medium sm:text-6xl"
          >
            {messages.browseByCategory}
          </h1>
          <p className="text-muted">{messages.browseByCategoryDescription}</p>
        </header>
        {result.error ? (
          <ErrorState title={messages.categoryError} messages={messages} />
        ) : result.records.length === 0 ? (
          <EmptyState
            title={messages.categoryEmpty}
            description={messages.browseByCategoryDescription}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.records.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="border-border bg-surface rounded-xl border p-5 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <h2 className="text-xl font-semibold">
                  {locale === "zh" ? category.name_zh : category.name_en}
                </h2>
                <p className="text-muted mt-2 text-sm">/{category.slug}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
