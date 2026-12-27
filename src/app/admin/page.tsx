import Link from "next/link";
import { redirect, notFound } from "next/navigation";

import { AppShell } from "@/components/shared/app-shell";
import { EmptyState, ErrorState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getAdminProviders } from "@/modules/admin/providers/server";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    sort?: string;
  }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/admin", "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const params = await searchParams;
  const result = await getAdminProviders(
    params.q,
    params.status,
    params.page,
    params.sort,
  );
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-6xl space-y-8"
        aria-labelledby="admin-title"
      >
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
              {messages.adminWorkspace}
            </p>
            <h1 id="admin-title" className="mt-2 text-4xl font-medium">
              {messages.adminOperations}
            </h1>
            <p className="text-muted mt-2 max-w-2xl">
              {messages.adminOperationsDescription}
            </p>
          </div>
        </header>
        <Link
          className="text-accent inline-block font-semibold underline"
          href="/admin/commissions"
        >
          {locale === "zh"
            ? "全平台佣金与体验期"
            : "Platform commission & trials"}
        </Link>
        <section aria-labelledby="admin-attention-title" className="space-y-4">
          <div>
            <h2 id="admin-attention-title" className="text-2xl font-semibold">
              {messages.adminAttentionTitle}
            </h2>
            <p className="text-muted mt-1 text-sm">
              {messages.adminOperationsDescription}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                href: "/admin/operations",
                label: messages.adminClaims,
                description: messages.adminClaimsEmpty,
              },
              {
                href: "/admin/operations",
                label: messages.adminImports,
                description: messages.adminImportsEmpty,
              },
              {
                href: "/admin/taxonomy",
                label: messages.adminTaxonomy,
                description: messages.adminTaxonomyDescription,
              },
              {
                href: "/admin/audit",
                label: messages.adminAuditTitle,
                description: messages.adminAuditDescription,
              },
            ].map((area) => (
              <Link
                key={area.href}
                href={area.href}
                className="border-border bg-surface hover:border-accent rounded-xl border p-4"
              >
                <strong className="block">{area.label}</strong>
                <span className="text-muted mt-1 block text-sm">
                  {area.description}
                </span>
              </Link>
            ))}
          </div>
        </section>
        <section
          aria-labelledby="admin-marketplace-title"
          className="space-y-4"
        >
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="admin-marketplace-title"
                className="text-2xl font-semibold"
              >
                {messages.adminProviders}
              </h2>
              <p className="text-muted mt-1 text-sm">
                {messages.adminProviderSearch}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                className="bg-accent rounded-md px-4 py-2 font-semibold text-white"
                href="/admin/providers/new"
              >
                {messages.adminProviderNew}
              </Link>
              <Link
                className="border-border rounded-md border px-4 py-2 text-sm"
                href={`/api/admin/providers/export?q=${encodeURIComponent(params.q ?? "")}&status=${encodeURIComponent(params.status ?? "")}`}
              >
                {messages.adminProviderExport}
              </Link>
            </div>
          </header>
          <form
            className="border-border bg-surface grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_auto_auto]"
            method="get"
          >
            <input
              aria-label={messages.adminProviderSearch}
              name="q"
              defaultValue={params.q}
              placeholder={messages.adminProviderSearch}
              className="border-border min-h-10 rounded-md border px-3"
            />
            <select
              aria-label={messages.adminProviderStatus}
              name="status"
              defaultValue={params.status ?? ""}
              className="border-border min-h-10 rounded-md border px-3"
            >
              <option value="">{messages.adminProviderStatus}</option>
              <option value="active">{messages.adminStatusActive}</option>
              <option value="inactive">{messages.adminStatusInactive}</option>
            </select>
            <select
              aria-label={messages.adminProviderSort}
              name="sort"
              defaultValue={params.sort ?? "updated_desc"}
              className="border-border min-h-10 rounded-md border px-3"
            >
              <option value="updated_desc">
                {messages.adminProviderSortUpdated}
              </option>
              <option value="name_asc">
                {messages.adminProviderSortNameAsc}
              </option>
              <option value="name_desc">
                {messages.adminProviderSortNameDesc}
              </option>
            </select>
            <button
              className="bg-accent rounded-md px-4 font-semibold text-white"
              type="submit"
            >
              {messages.providerApplyFilters}
            </button>
          </form>
          {result.error ? (
            <ErrorState
              title={messages.adminOperationsError}
              messages={messages}
            />
          ) : (
            <div className="grid gap-4">
              {!result.providers.length ? (
                <EmptyState
                  title={messages.providerDirectoryEmpty}
                  description={messages.adminProviderSearch}
                />
              ) : null}
              {result.providers.map((provider) => (
                <article
                  key={provider.id}
                  className="border-border bg-surface flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
                >
                  <div>
                    <h2 className="text-lg font-semibold">{provider.name}</h2>
                    <p className="text-muted text-sm">
                      /{provider.slug} ·{" "}
                      {provider.category ?? messages.providers} ·{" "}
                      {provider.status === "active"
                        ? messages.adminStatusActive
                        : messages.adminStatusInactive}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      className="border-border rounded-md border px-3 py-2 text-sm"
                      href={`/admin/providers/${provider.id}`}
                    >
                      {messages.adminProviderEdit}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
          {!result.error && (result.page > 1 || result.hasNextPage) ? (
            <nav
              className="flex justify-between"
              aria-label="Provider pagination"
            >
              {result.page > 1 ? (
                <Link
                  className="underline"
                  href={`/admin?q=${encodeURIComponent(params.q ?? "")}&status=${encodeURIComponent(params.status ?? "")}&sort=${encodeURIComponent(params.sort ?? "updated_desc")}&page=${result.page - 1}`}
                >
                  {messages.providerPrevious}
                </Link>
              ) : (
                <span />
              )}
              {result.hasNextPage ? (
                <Link
                  className="underline"
                  href={`/admin?q=${encodeURIComponent(params.q ?? "")}&status=${encodeURIComponent(params.status ?? "")}&sort=${encodeURIComponent(params.sort ?? "updated_desc")}&page=${result.page + 1}`}
                >
                  {messages.providerNext}
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      </section>
    </AppShell>
  );
}
