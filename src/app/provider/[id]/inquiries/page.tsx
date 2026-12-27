import { redirect } from "next/navigation";
import { InboxError } from "@/modules/inquiries/components/inbox-feedback";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getManageableProviders } from "@/modules/providers/portal-server";
import { getProviderInquiries } from "@/modules/inquiries/server";
import { InquiryReplyForm } from "@/modules/inquiries/components/inquiry-form";

export default async function ProviderInquiriesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const claims = await requireVerifiedAuthClaims();
  const { id } = await params;
  if (!claims)
    redirect(`/provider/sign-in?next=%2Fprovider%2F${id}%2Finquiries`);

  const [{ locale, messages }, portfolio, { inquiries, error }] =
    await Promise.all([
      getRequestMessages(),
      getManageableProviders(),
      getProviderInquiries(id),
    ]);
  const provider = portfolio.providers.find((p) => p.id === id);
  if (!provider) redirect("/provider?provider=all");
  const isZh = locale === "zh";

  return (
    <ProviderShell
      locale={locale}
      messages={messages}
      provider={provider}
      providers={portfolio.providers}
    >
      <section className="space-y-6">
        <h1 className="text-3xl font-bold">
          {isZh ? "家长咨询收件箱" : "Parent Inquiries"}
        </h1>

        {error ? (
          <InboxError locale={locale} />
        ) : inquiries.length === 0 ? (
          <p className="border-border bg-surface text-muted rounded-xl border p-6 text-sm">
            {isZh ? "暂无家长咨询。" : "No parent inquiries yet."}
          </p>
        ) : (
          <ul className="space-y-4">
            {inquiries.map((inq) => (
              <li
                key={inq.id}
                className="border-border bg-surface space-y-2 rounded-xl border p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{inq.subject}</h2>
                  <span className="bg-surface-muted rounded-full px-3 py-1 text-xs font-semibold">
                    {inq.status}
                  </span>
                </div>
                <p className="text-sm">{inq.message}</p>
                {inq.reply_message ? (
                  <p className="bg-surface-muted rounded-lg p-3 text-sm">
                    <strong className="mr-1">
                      {isZh ? "已回复：" : "Replied:"}
                    </strong>
                    {inq.reply_message}
                  </p>
                ) : (
                  <InquiryReplyForm
                    inquiryId={inq.id}
                    providerId={id}
                    locale={locale}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </ProviderShell>
  );
}
