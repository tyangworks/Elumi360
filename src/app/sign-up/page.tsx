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
  const merchant =
    typeof params.next === "string" &&
    /^\/(provider(?:\/|$)|account\/provider-claims(?:\?|$))/.test(params.next);
  return (
    <AuthShell
      title={messages.createAccount}
      locale={locale}
      messages={messages}
    >
      {merchant ? (
        <p className="text-muted text-sm">
          {locale === "zh"
            ? "先创建个人账号，再查找并认领已有机构，或创建新机构。已有账号可直接登录。"
            : locale === "fr"
              ? "Créez un compte personnel pour revendiquer ou créer un établissement. Si vous avez déjà un compte, connectez-vous."
              : "Use your individual account to claim an existing organization or create one. Already have an account? Sign in below."}
        </p>
      ) : null}
      <SignUpForm next={params.next} messages={messages} />
    </AuthShell>
  );
}
