import { redirect } from "next/navigation";
import { ProviderShell } from "@/components/shared/provider-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getManageableProviders } from "@/modules/providers/portal-server";
import {
  getProviderInvitations,
  getProviderMembers,
} from "@/modules/invitations/server";
import { TeamInvitationManager } from "@/modules/invitations/components/team-manager";

export default async function ProviderTeamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const claims = await requireVerifiedAuthClaims();
  const { id } = await params;
  if (!claims) redirect(`/provider/sign-in?next=%2Fprovider%2F${id}%2Fteam`);

  const [{ locale, messages }, portfolio, { invitations }, { members }] =
    await Promise.all([
      getRequestMessages(),
      getManageableProviders(),
      getProviderInvitations(id),
      getProviderMembers(id),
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
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">
            {isZh ? "团队成员与邀请" : "Team & Staff Invitations"}
          </h1>
          <p className="text-muted text-sm">
            {isZh
              ? `当前有效成员数：${members.length}`
              : `Active team members visible to you: ${members.length}`}
          </p>
        </div>
        <TeamInvitationManager
          providerId={id}
          invitations={invitations}
          locale={locale}
        />
      </section>
    </ProviderShell>
  );
}
