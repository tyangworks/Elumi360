import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { ImportWorkbench } from "@/modules/admin/imports/components/workbench";
import { getProviderImportQuality } from "@/modules/admin/imports/actions";

export default async function AdminImportsPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/admin/imports", "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const qualityRecords = await getProviderImportQuality();
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-5xl space-y-6">
        <h1 className="text-4xl font-medium">
          {messages.adminImportWorkbench}
        </h1>
        <p className="text-muted">{messages.adminImportDescription}</p>
        <ImportWorkbench messages={messages} qualityRecords={qualityRecords} />
      </section>
    </AppShell>
  );
}
