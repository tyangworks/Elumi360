import { redirect, notFound } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getAdminProviderById } from "@/modules/admin/providers/server";
import {
  ProviderForm,
  ProviderStatusButton,
} from "@/modules/admin/providers/components/provider-form";
export default async function AdminProviderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath(`/admin/providers/${(await params).id}`, "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const id = (await params).id;
  const provider = await getAdminProviderById(id);
  if (!provider) notFound();
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-medium">{messages.adminProviderEdit}</h1>
          <ProviderStatusButton provider={provider} messages={messages} />
        </header>
        <ProviderForm provider={provider} messages={messages} />
      </section>
    </AppShell>
  );
}
