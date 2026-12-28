import { getProviderLocations } from "@/modules/locations/server";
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

  const [
    { locale, messages },
    portfolio,
    { invitations, error: inviteError },
    { members, error: memberError },
    campuses,
  ] = await Promise.all([
    getRequestMessages(),
    getManageableProviders(),
    getProviderInvitations(id),
    getProviderMembers(id),
    getProviderLocations(id),
  ]);
  const provider = portfolio.providers.find((p) => p.id === id);
  if (!provider) redirect("/provider?provider=all");
  const owner = members.some(
    (m) =>
      m.profile_id === claims.sub &&
      m.role === "owner" &&
      m.status === "active",
  );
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
              ? `有效负责人和员工数：${members.filter((m) => m.status === "active").length}`
              : `Active owners and staff: ${members.filter((m) => m.status === "active").length}`}
          </p>
        </div>
        {memberError || inviteError || campuses.error ? (
          <p role="alert">{messages.providerPortalLoadError}</p>
        ) : !owner ? (
          <p>
            {isZh
              ? "只有机构负责人可邀请成员或更改权限。"
              : "Only the owner can manage invitations and access."}
          </p>
        ) : (
          <TeamInvitationManager
            members={members}
            locations={campuses.locations}
            providerId={id}
            invitations={invitations}
            locale={locale}
          />
        )}
      </section>
    </ProviderShell>
  );
}
