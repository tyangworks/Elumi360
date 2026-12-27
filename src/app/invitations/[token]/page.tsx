import { redirect } from "next/navigation";
import { AppShell } from "@/components/shared/app-shell";
import { Button } from "@/components/ui/button";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { signInPath } from "@/modules/auth/redirects";
import { acceptInvitationAction } from "@/modules/invitations/actions";

export default async function AcceptInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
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
        <form
          action={async () => {
            "use server";
            const res = await acceptInvitationAction(token);
            if (res.ok && res.providerId) {
              redirect(`/provider/${res.providerId}`);
            }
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
