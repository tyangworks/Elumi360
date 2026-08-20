import Link from "next/link";

import { AuthShell } from "@/modules/auth/components/auth-shell";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function CheckEmailPage() {
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell title={messages.checkEmail} locale={locale} messages={messages}>
      <div className="space-y-4">
        <p>{messages.checkEmailDescription}</p>
        <Link className="underline" href="/sign-in">
          {messages.returnToSignIn}
        </Link>
      </div>
    </AuthShell>
  );
}
