import { AuthShell } from "@/modules/auth/components/auth-shell";
import { SignInForm } from "@/modules/auth/components/sign-in-form";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell title={messages.signIn} locale={locale} messages={messages}>
      <SignInForm next={params.next} messages={messages} />
    </AuthShell>
  );
}
