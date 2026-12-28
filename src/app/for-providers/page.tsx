import Link from "next/link";
import { AppShell } from "@/components/shared/app-shell";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

export default async function ForProvidersPage() {
  const { locale, messages } = await getRequestMessages();
  const authenticated = Boolean(await getVerifiedAuthClaims());
  return (
    <AppShell authenticated={authenticated} locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-3xl space-y-6"
        aria-labelledby="for-providers-title"
      >
        <p className="text-accent text-xs font-bold uppercase">
          {messages.forProviders}
        </p>
        <h1 id="for-providers-title" className="text-4xl font-bold">
          {messages.providerPortal}
        </h1>
        <p className="text-muted text-lg">
          {locale === "zh"
            ? "使用同一个账号入驻或认领机构，审核后即可维护课程、安排场次和管理招生。已有家长账号可直接登录。"
            : locale === "fr"
              ? "Utilisez votre compte pour créer ou revendiquer un établissement et gérer vos cours."
              : "Create or claim an organization, then manage classes, dates and enrollment. You can use your existing family account."}
        </p>
        <div className="flex flex-wrap gap-3">
          {authenticated ? (
            <Link
              className="bg-accent rounded-md px-4 py-3 font-semibold text-white"
              href="/provider"
            >
              {messages.providerPortalEnter}
            </Link>
          ) : (
            <>
              <Link
                className="bg-accent rounded-md px-4 py-3 font-semibold text-white"
                href="/provider/sign-up"
              >
                {messages.providerPortalStartFree}
              </Link>
              <Link
                className="border-border rounded-md border px-4 py-3 font-semibold"
                href="/provider/sign-in"
              >
                {messages.signIn}
              </Link>
            </>
          )}
        </div>
      </section>
    </AppShell>
  );
}
