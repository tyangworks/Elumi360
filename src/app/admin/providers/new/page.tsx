import { redirect, notFound } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { ProviderForm } from "@/modules/admin/providers/components/provider-form";
export default async function NewProviderPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/admin/providers/new", "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <h1 className="text-4xl font-medium">{messages.adminProviderNew}</h1>
        <ProviderForm messages={messages} />
      </section>
    </AppShell>
  );
}
