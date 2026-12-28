import { getManageableProvider } from "@/modules/providers/portal-server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { Button } from "@/components/ui/button";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { signInPath } from "@/modules/auth/redirects";
import { acceptInvitationAction } from "@/modules/invitations/actions";

export default async function AcceptInvitationPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ failed?: string }>;
  params: Promise<{ token: string }>;
}) {
  const failed = (await searchParams).failed;
  const { token } = await params;
  const { locale, messages } = await getRequestMessages();
  const claims = await getVerifiedAuthClaims();
  const isZh = locale === "zh";

  if (!claims) {
    redirect(signInPath(undefined, `/invitations/${token}`));
  }

  return (
    <AppShell authenticated locale={locale} messages={messages}>
      <section className="border-border bg-surface mx-auto w-full max-w-lg space-y-5 rounded-2xl border p-8">
        <h1 className="text-2xl font-bold">
          {isZh ? "接受机构团队邀请" : "Accept Team Invitation"}
        </h1>
        <p className="text-muted text-sm">
          {isZh
            ? `您将使用当前登录账号 (${claims.email ?? ""}) 加入该服务机构团队。`
            : `You will join this provider team using your signed-in account (${claims.email ?? ""}).`}
        </p>
        {failed ? (
          <p role="alert">
            {isZh
              ? "邀请已失效、邮箱未验证或与邀请不符。请确认账号或联系机构重新邀请。"
              : "Check your verified email and account. This invitation may have expired or been revoked."}
          </p>
        ) : null}
        <form
          action={async () => {
            "use server";
            const res = await acceptInvitationAction(token);
            if (res.ok && res.providerId) {
              redirect(
                (await getManageableProvider(res.providerId))
                  ? `/provider/${res.providerId}`
                  : "/provider/teaching",
              );
            }
            redirect("/invitations/" + encodeURIComponent(token) + "?failed=1");
          }}
        >
          <Button type="submit">
            {isZh ? "接受邀请并进入工作台" : "Accept & Open Workspace"}
          </Button>
        </form>
      </section>
    </AppShell>
  );
}
