import { redirect, notFound } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ProviderDraftPreview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await getVerifiedAuthClaims()))
    redirect(
      `/provider/sign-in?next=${encodeURIComponent(`/provider/${(await params).id}/preview`)}`,
    );
  const id = (await params).id;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("provider_get_manageable", {
    p_provider_id: id,
  });
  if (error || !data) notFound();
  const { locale, messages } = await getRequestMessages();
  return (
    <AppShell authenticated locale={locale} messages={messages}>
      <article className="mx-auto w-full max-w-3xl space-y-6">
        <p className="text-accent text-xs font-bold uppercase">
          {messages.providerPortalPreview}
        </p>
        <h1 className="text-4xl font-bold">
          {locale === "zh" ? (data.name_zh ?? data.name) : data.name}
        </h1>
        <p className="text-muted">
          {data.status === "inactive"
            ? messages.adminStatusInactive
            : messages.adminStatusActive}
        </p>
        {data.description ? (
          <p className="leading-7">{data.description}</p>
        ) : null}
        {data.public_address ? <p>{data.public_address}</p> : null}
        {data.public_email ? <p>{data.public_email}</p> : null}
        {data.website_url ? (
          <a className="underline" href={data.website_url}>
            {messages.providerWebsite}
          </a>
        ) : null}
      </article>
    </AppShell>
  );
}
