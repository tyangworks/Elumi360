import { redirect, notFound } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getAdminOperations } from "@/modules/admin/operations/server";
import { OperationsPanel } from "@/modules/admin/operations/components/operations-panel";
import { AppShell } from "@/components/shared/app-shell";
import { ErrorState } from "@/components/shared/status";
import Link from "next/link";

export default async function AdminOperationsPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims) {
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/admin/operations", "/account"))}`,
    );
  }
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const result = await getAdminOperations();

  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-5xl space-y-8"
        id="operations"
        aria-labelledby="admin-operations-title"
      >
        <header className="space-y-2">
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.homeEyebrow}
          </p>
          <h1
            className="mt-3 text-4xl font-medium sm:text-6xl"
            id="admin-operations-title"
          >
            {messages.adminOperations}
          </h1>
          <p className="text-muted max-w-2xl text-lg leading-7">
            {messages.adminOperationsDescription}
          </p>
          <p className="text-muted text-sm">{messages.adminQueueSummary}</p>
          <Link className="underline" href="/admin/imports">
            {messages.adminImportWorkbench}
          </Link>
        </header>
        {result.error ? (
          <ErrorState
            title={messages.adminOperationsError}
            messages={messages}
          />
        ) : (
          <OperationsPanel
            claims={result.claims}
            imports={result.imports}
            messages={messages}
          />
        )}
      </section>
    </AppShell>
  );
}
