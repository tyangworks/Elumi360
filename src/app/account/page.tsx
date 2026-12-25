import { redirect } from "next/navigation";

import { signOutCurrentSession } from "@/modules/auth/actions";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getCurrentProfile } from "@/modules/profiles/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function AccountPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount");
  const { profile } = await getCurrentProfile();
  const { locale, messages } = await getRequestMessages();
  const isZh = locale === "zh";

  return (
    <section
      className="mx-auto w-full max-w-2xl space-y-6"
      aria-labelledby="account-title"
    >
      <h1 id="account-title" className="text-3xl font-bold">
        {messages.yourAccount}
      </h1>
      <p>{messages.signedIn}</p>
      {profile?.display_name ? <p>{profile.display_name}</p> : null}
      {claims.email ? <p className="text-muted">{claims.email}</p> : null}
      <nav aria-label={messages.providerNavigation} className="grid gap-3">
        <Link className="underline" href="/account/family">
          {isZh ? "家庭档案与收藏" : "Family & Saved Activities"}
        </Link>
        <Link className="underline" href="/account/enrollments">
          {isZh ? "我的报名与订单" : "My Enrollments"}
        </Link>
        <Link className="underline" href="/account/inquiries">
          {isZh ? "我的咨询" : "My Inquiries"}
        </Link>
        <Link className="underline" href="/account/notifications">
          {isZh ? "消息通知" : "Notifications"}
        </Link>
        <Link className="underline" href="/provider?provider=all">
          {messages.providerPortalMyProviders}
        </Link>
        <Link className="underline" href="/provider/create">
          {messages.providerPortalCreate}
        </Link>
        <Link className="underline" href="/claim">
          {messages.providerClaimAction}
        </Link>
        <Link className="underline" href="/account/provider-claims">
          {messages.providerWorkspaceClaims}
        </Link>
        <Link className="underline" href="/account">
          {messages.account}
        </Link>
        <Link className="underline" href="/account/profile">
          {messages.editProfile}
        </Link>
        <Link className="underline" href="/account/security">
          {messages.accountSecurity}
        </Link>
      </nav>
      <form action={signOutCurrentSession}>
        <Button type="submit">{messages.signOut}</Button>
      </form>
    </section>
  );
}
