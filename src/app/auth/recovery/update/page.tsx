import { redirect } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { AuthShell } from "@/modules/auth/components/auth-shell";
import { PasswordUpdateForm } from "@/modules/auth/components/password-update-form";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

export default async function RecoveryUpdatePage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims) redirect("/auth/error?code=recovery_failed");
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell
      title={messages.passwordRecoveryUpdate}
      locale={locale}
      messages={messages}
    >
      <p className="text-muted text-sm">
        {messages.passwordRecoveryUpdateDescription}
      </p>
      <PasswordUpdateForm messages={messages} />
    </AuthShell>
  );
}
