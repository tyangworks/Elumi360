import { redirect } from "next/navigation";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { ProviderPortalForm } from "@/modules/providers/portal-form";
import { getProviderTaxonomyCatalog } from "@/modules/providers/portal-server";

export default async function ProviderCreatePage() {
  if (!(await getVerifiedAuthClaims()))
    redirect("/provider/sign-in?next=%2Fprovider%2Fcreate");
  const { locale, messages } = await getRequestMessages();
  const taxonomy = await getProviderTaxonomyCatalog();
  if (taxonomy.error) {
    return (
      <ProviderShell locale={locale} messages={messages}>
        <p className="text-danger" role="alert">
          {messages.providerTaxonomyLoadError}
        </p>
      </ProviderShell>
    );
  }
  return (
    <ProviderShell locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <h1 className="text-4xl font-bold">{messages.providerPortalCreate}</h1>
        <p className="text-muted">{messages.providerPortalDescription}</p>
        <ProviderPortalForm messages={messages} taxonomy={taxonomy.options} />
      </section>
    </ProviderShell>
  );
}
