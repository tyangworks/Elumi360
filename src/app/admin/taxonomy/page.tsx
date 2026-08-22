import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AppShell } from "@/components/shared/app-shell";
import { ErrorState, EmptyState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getAdminTaxonomy } from "@/modules/taxonomy/server";
import {
  TaxonomyAssignmentForm,
  TaxonomyCreateForm,
  TaxonomyLifecycleForm,
} from "./components";

export default async function AdminTaxonomyPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/admin/taxonomy", "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const result = await getAdminTaxonomy();
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-6xl space-y-8"
        aria-labelledby="taxonomy-title"
      >
        <header className="space-y-3">
          <Link className="text-accent text-sm underline" href="/admin">
            {messages.adminProviders}
          </Link>
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.adminWorkspace}
          </p>
          <h1 id="taxonomy-title" className="text-4xl font-medium">
            {messages.adminTaxonomy}
          </h1>
          <p className="text-muted max-w-3xl">
            {messages.adminTaxonomyDescription}
          </p>
        </header>
        {result.error ? (
          <ErrorState title={messages.adminTaxonomyError} messages={messages} />
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-3">
              <TaxonomyCreateForm
                kind="category"
                title={messages.adminTaxonomyCreateCategory}
                messages={messages}
                includeParent
                parentOptions={result.categories
                  .filter((item) => item.status === "active")
                  .map((item) => ({
                    id: item.id,
                    name: locale === "zh" ? item.name_zh : item.name_en,
                    slug: item.slug,
                  }))}
              />
              <TaxonomyCreateForm
                kind="type"
                title={messages.adminTaxonomyCreateType}
                messages={messages}
              />
              <TaxonomyCreateForm
                kind="alias"
                title={messages.adminTaxonomyCreateAlias}
                messages={messages}
                categoryOptions={result.categories
                  .filter((item) => item.status === "active")
                  .map((item) => ({
                    id: item.id,
                    name: locale === "zh" ? item.name_zh : item.name_en,
                    slug: item.slug,
                  }))}
                typeOptions={result.types
                  .filter((item) => item.status === "active")
                  .map((item) => ({
                    id: item.id,
                    name: locale === "zh" ? item.name_zh : item.name_en,
                    code: item.code,
                  }))}
              />
              <TaxonomyAssignmentForm
                messages={messages}
                providers={result.providers.map((provider) => ({
                  id: provider.id,
                  slug: provider.slug,
                  name:
                    locale === "zh" && provider.name_zh
                      ? provider.name_zh
                      : provider.name,
                }))}
                providerTypes={result.types
                  .filter((item) => item.status === "active")
                  .map((item) => ({
                    id: item.id,
                    code: item.code,
                    name: locale === "zh" ? item.name_zh : item.name_en,
                  }))}
                categories={result.categories
                  .filter((item) => item.status === "active")
                  .map((item) => ({
                    id: item.id,
                    slug: item.slug,
                    name: locale === "zh" ? item.name_zh : item.name_en,
                  }))}
              />
            </div>
            <TaxonomyList
              title={messages.adminTaxonomyCategories}
              empty={messages.adminTaxonomyEmpty}
              records={result.categories.map((item) => ({
                id: item.id,
                updated_at: item.updated_at,
                code: item.code,
                slug: item.slug,
                name: locale === "zh" ? item.name_zh : item.name_en,
                status: item.status,
                reference_count: item.reference_count,
                parent_id: item.parent_id,
                successors: result.categories
                  .filter(
                    (successor) =>
                      successor.status === "active" && successor.id !== item.id,
                  )
                  .map((successor) => ({
                    id: successor.id,
                    name:
                      locale === "zh" ? successor.name_zh : successor.name_en,
                    slugOrCode: successor.slug,
                  })),
                kind: "category" as const,
              }))}
              messages={messages}
            />
            <TaxonomyList
              title={messages.adminTaxonomyTypes}
              empty={messages.adminTaxonomyEmpty}
              records={result.types.map((item) => ({
                id: item.id,
                updated_at: item.updated_at,
                code: item.code,
                slug: item.slug,
                name: locale === "zh" ? item.name_zh : item.name_en,
                status: item.status,
                reference_count: item.reference_count,
                parent_id: null,
                successors: result.types
                  .filter(
                    (successor) =>
                      successor.status === "active" && successor.id !== item.id,
                  )
                  .map((successor) => ({
                    id: successor.id,
                    name:
                      locale === "zh" ? successor.name_zh : successor.name_en,
                    slugOrCode: successor.code,
                  })),
                kind: "type" as const,
              }))}
              messages={messages}
            />
            <section
              className="border-border bg-surface rounded-xl border p-5"
              aria-labelledby="aliases-title"
            >
              <h2 id="aliases-title" className="text-xl font-semibold">
                {messages.adminTaxonomyAliases}
              </h2>
              {result.aliases.length === 0 ? (
                <p className="text-muted mt-3">{messages.adminTaxonomyEmpty}</p>
              ) : (
                <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  {result.aliases.map((alias) => (
                    <li
                      key={alias.id}
                      className="border-border rounded-md border p-3"
                    >
                      <strong>{alias.alias}</strong>
                      <span className="text-muted block text-xs">
                        {alias.activity_category_id
                          ? messages.adminTaxonomyCategoryTarget
                          : messages.adminTaxonomyTypeTarget}{" "}
                        · {alias.target_name}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section
              className="border-border bg-surface rounded-xl border p-5"
              aria-labelledby="legacy-title"
            >
              <h2 id="legacy-title" className="text-xl font-semibold">
                {messages.adminTaxonomyLegacyReview}
              </h2>
              {result.legacy.length === 0 ? (
                <p className="text-muted mt-3">{messages.adminTaxonomyEmpty}</p>
              ) : (
                <ul className="mt-4 grid gap-2 text-sm">
                  {result.legacy.map((item) => (
                    <li
                      key={item.id}
                      className="border-border rounded-md border p-3"
                    >
                      <code>{item.raw_value}</code> · {item.source_field}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </section>
    </AppShell>
  );
}

function TaxonomyList({
  title,
  empty,
  records,
  messages,
}: {
  title: string;
  empty: string;
  records: readonly {
    id: string;
    updated_at: string;
    code: string;
    slug: string;
    name: string;
    status: string;
    reference_count: number;
    parent_id: string | null;
    successors: readonly { id: string; name: string; slugOrCode: string }[];
    kind: "category" | "type";
  }[];
  messages: Record<string, string>;
}) {
  return (
    <section
      className="border-border bg-surface rounded-xl border p-5"
      aria-labelledby={`${title}-title`}
    >
      <h2 id={`${title}-title`} className="text-xl font-semibold">
        {title}
      </h2>
      {records.length === 0 ? (
        <EmptyState title={empty} description="" />
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {records.map((item) => (
            <article
              key={item.id}
              className="border-border rounded-lg border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="text-muted text-sm">
                    <code>{item.code}</code> · /{item.slug}
                  </p>
                  <p className="text-muted text-xs">
                    {messages.adminTaxonomyReferences}: {item.reference_count}
                    {item.parent_id
                      ? ` · ${messages.adminTaxonomyParentView}: ${item.parent_id}`
                      : ""}
                  </p>
                </div>
                <span className="text-muted text-xs">
                  {item.status === "deprecated"
                    ? messages.adminTaxonomyDeprecated
                    : messages.adminStatusActive}
                </span>
              </div>
              {item.status === "active" ? (
                <TaxonomyLifecycleForm
                  kind={item.kind}
                  id={item.id}
                  updatedAt={item.updated_at}
                  messages={messages}
                  successors={item.successors}
                />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
