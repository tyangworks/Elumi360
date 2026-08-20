import { redirect, notFound } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getAdminOperations } from "@/modules/admin/operations/server";
import { OperationsPanel } from "@/modules/admin/operations/components/operations-panel";
import { AppShell } from "@/components/shared/app-shell";
import { ErrorState } from "@/components/shared/status";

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
    <AppShell authenticated locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-3xl space-y-8"
        aria-labelledby="admin-operations-title"
      >
        <header className="space-y-2">
          <h1 className="text-3xl font-bold" id="admin-operations-title">
            {messages.adminOperations}
          </h1>
          <p className="text-muted">{messages.adminOperationsDescription}</p>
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
