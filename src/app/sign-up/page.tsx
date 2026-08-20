import { AuthShell } from "@/modules/auth/components/auth-shell";
import { SignUpForm } from "@/modules/auth/components/sign-up-form";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell
      title={messages.createAccount}
      locale={locale}
      messages={messages}
    >
      <SignUpForm next={params.next} messages={messages} />
    </AuthShell>
  );
}
