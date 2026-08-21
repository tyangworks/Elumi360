import { AuthShell } from "@/modules/auth/components/auth-shell";
import { RecoveryForm } from "@/modules/auth/components/recovery-form";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function RecoveryPage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell
      title={messages.passwordRecovery}
      locale={locale}
      messages={messages}
    >
      <p className="text-muted text-sm">
        {messages.passwordRecoveryDescription}
      </p>
      <RecoveryForm messages={messages} />
    </AuthShell>
  );
}
