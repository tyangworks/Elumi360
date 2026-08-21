import Link from "next/link";

import { AuthShell } from "@/modules/auth/components/auth-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell title={messages.authIssue} locale={locale} messages={messages}>
      <div className="space-y-4">
        <p>
          {code === "confirmation_failed"
            ? messages.confirmationFailed
            : code === "oauth_failed"
              ? messages.oauthUnavailable
              : code === "recovery_failed"
                ? messages.recoveryUnavailable
                : messages.invalidAuthRequest}
        </p>
        <Link className="underline" href="/sign-in">
          {messages.returnToSignIn}
        </Link>
      </div>
    </AuthShell>
  );
}
