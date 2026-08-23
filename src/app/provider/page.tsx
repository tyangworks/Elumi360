import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getManageableProviders } from "@/modules/providers/portal-server";

export default async function ProviderPortalPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/provider/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/provider", "/provider"))}`,
    );
  const { locale, messages } = await getRequestMessages();
  const result = await getManageableProviders();
  return (
    <AppShell authenticated locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-4xl space-y-8"
        aria-labelledby="provider-portal-title"
      >
        <header className="space-y-2">
          <h1 id="provider-portal-title" className="text-4xl font-bold">
            {messages.providerPortal}
          </h1>
          <p className="text-muted">{messages.providerPortalDescription}</p>
        </header>
        {result.error ? (
          <p className="text-danger" role="alert">
            {messages.providerPortalLoadError}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold">
                {messages.providerPortalMyProviders}
              </h2>
              <Link
                className="bg-accent rounded-md px-4 py-3 font-semibold text-white"
                href="/provider/create"
              >
                {messages.providerPortalCreate}
              </Link>
            </div>
            {result.providers.length === 0 ? (
              <p className="text-muted">{messages.providerPortalEmpty}</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {result.providers.map((provider) => (
                  <li
                    className="border-border bg-surface rounded-xl border p-5"
                    key={provider.id}
                  >
                    <h3 className="text-xl font-semibold">{provider.name}</h3>
                    <p className="text-muted text-sm">
                      {provider.status === "active"
                        ? messages.adminStatusActive
                        : messages.adminStatusInactive}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link
                        className="underline"
                        href={`/provider/${provider.id}`}
                      >
                        {messages.providerPortalEdit}
                      </Link>
                      {provider.status === "active" ? (
                        <Link
                          className="underline"
                          href={`/providers/${provider.slug}`}
                        >
                          {messages.providerExploreAction}
                        </Link>
                      ) : (
                        <Link
                          className="underline"
                          href={`/provider/${provider.id}/preview`}
                        >
                          {messages.providerPortalPreview}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </AppShell>
  );
}
