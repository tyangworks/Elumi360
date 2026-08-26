import { redirect } from "next/navigation";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { ProviderPortalForm } from "@/modules/providers/portal-form";

export default async function ProviderCreatePage() {
  if (!(await getVerifiedAuthClaims()))
    redirect("/provider/sign-in?next=%2Fprovider%2Fcreate");
  const { locale, messages } = await getRequestMessages();
  return (
    <ProviderShell locale={locale} messages={messages}>
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <h1 className="text-4xl font-bold">{messages.providerPortalCreate}</h1>
        <p className="text-muted">{messages.providerPortalDescription}</p>
        <ProviderPortalForm messages={messages} />
      </section>
    </ProviderShell>
  );
}
