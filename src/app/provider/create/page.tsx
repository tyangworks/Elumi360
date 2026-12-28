import Link from "next/link";
import { redirect } from "next/navigation";
import { ProviderShell } from "@/components/shared/provider-shell";
import { PageHeader } from "@/components/shared/provider-ui";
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
        <Link href="/provider/create" className="text-accent underline">
          {messages.providerRetry}
        </Link>
      </ProviderShell>
    );
  }
  return (
    <ProviderShell locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <PageHeader
          title={messages.providerPortalCreate}
          description={messages.providerPortalDescription}
        />
        <Link className="text-accent block underline" href="/provider/claims">
          {messages.providerPortalClaimExisting} →
        </Link>
        <ProviderPortalForm messages={messages} taxonomy={taxonomy.options} />
      </section>
    </ProviderShell>
  );
}
