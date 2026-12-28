import Link from "next/link";

import { AuthShell } from "@/modules/auth/components/auth-shell";
import { getRequestMessages } from "@/lib/i18n/server";

import { authLink, isBusinessTarget } from "@/modules/auth/redirects";

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const { locale, messages } = await getRequestMessages();
  return (
    <AuthShell
      business={isBusinessTarget(next)}
      title={messages.checkEmail}
      locale={locale}
      messages={messages}
    >
      <div className="space-y-4">
        <p>{messages.checkEmailDescription}</p>
        <Link className="underline" href={authLink("/sign-in", next)}>
          {messages.returnToSignIn}
        </Link>
      </div>
    </AuthShell>
  );
}
