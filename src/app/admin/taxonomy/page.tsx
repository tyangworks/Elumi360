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
  TaxonomyCreatePanel,
  TaxonomyLifecycleForm,
  TaxonomyRenameForm,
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
          <p className="text-sm">
            {locale === "zh"
              ? "启用的机构类型和服务大类会直接显示在机构入驻表单中。课程创建也使用这些服务分类。"
              : "Active provider types and categories appear on onboarding forms. Courses use the same activity categories."}
          </p>
          <a className="text-accent underline" href="#new-taxonomy">
            {locale === "zh"
              ? "添加机构类型或服务大类"
              : "Add a provider type or activity category"}
          </a>
        </header>
        {result.error ? (
          <ErrorState title={messages.adminTaxonomyError} messages={messages} />
        ) : (
          <>
            <TaxonomyList
              title={messages.adminTaxonomyCategories}
              empty={messages.adminTaxonomyEmpty}
              records={result.categories.map((item) => ({
                id: item.id,
                updated_at: item.updated_at,
                code: item.code,
                slug: item.slug,
                name: locale === "zh" ? item.name_zh : item.name_en,
                name_en: item.name_en,
                name_zh: item.name_zh,
                status: item.status,
                reference_count: item.reference_count,
                alias_count: result.aliases.filter(
                  (alias) => alias.activity_category_id === item.id,
                ).length,
                parent_id: item.parent_id,
                parent_name:
                  result.categories.find(
                    (parent) => parent.id === item.parent_id,
                  )?.[locale === "zh" ? "name_zh" : "name_en"] ?? null,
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
                name_en: item.name_en,
                name_zh: item.name_zh,
                status: item.status,
                reference_count: item.reference_count,
                alias_count: result.aliases.filter(
                  (alias) => alias.provider_type_id === item.id,
                ).length,
                parent_id: null,
                parent_name: null,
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
            <div id="new-taxonomy" className="scroll-mt-24" />
            <TaxonomyCreatePanel
              messages={messages}
              parentOptions={result.categories
                .filter((item) => item.status === "active")
                .map((item) => ({
                  id: item.id,
                  name: locale === "zh" ? item.name_zh : item.name_en,
                  slug: item.slug,
                }))}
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
    name_en: string;
    name_zh: string;
    status: string;
    reference_count: number;
    alias_count: number;
    parent_id: string | null;
    parent_name: string | null;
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
                  <p className="text-muted text-xs">
                    {messages.adminTaxonomyReferences}: {item.reference_count}
                    {item.parent_name
                      ? ` · ${messages.adminTaxonomyParentView}: ${item.parent_name}`
                      : ""}
                  </p>
                </div>
                <span className="text-muted text-xs">
                  {item.status === "deprecated"
                    ? messages.adminTaxonomyDeprecated
                    : messages.adminStatusActive}
                </span>
              </div>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer underline">
                  {messages.adminTaxonomyDetails}
                </summary>
                <dl className="text-muted mt-2 space-y-1 text-xs">
                  <div>
                    <dt className="inline font-semibold">
                      {messages.adminTaxonomyCode}:
                    </dt>{" "}
                    <dd className="inline">{item.code}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">
                      {messages.adminTaxonomySlug}:
                    </dt>{" "}
                    <dd className="inline">/{item.slug}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">
                      {messages.adminTaxonomyNameEn}:
                    </dt>{" "}
                    <dd className="inline">{item.name_en}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">
                      {messages.adminTaxonomyNameZh}:
                    </dt>{" "}
                    <dd className="inline">{item.name_zh}</dd>
                  </div>
                  <div>
                    {messages.adminTaxonomyAliasCount}: {item.alias_count}
                  </div>
                  {item.parent_name ? (
                    <div>
                      {messages.adminTaxonomyParentView}: {item.parent_name}
                    </div>
                  ) : null}
                </dl>
                {item.status === "active" ? (
                  <TaxonomyRenameForm
                    kind={item.kind}
                    id={item.id}
                    nameEn={item.name_en}
                    nameZh={item.name_zh}
                    updatedAt={item.updated_at}
                    messages={messages}
                  />
                ) : null}
              </details>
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
