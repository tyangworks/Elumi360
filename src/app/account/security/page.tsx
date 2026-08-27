import Link from "next/link";
import { redirect } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

export default async function AccountSecurityPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Fsecurity");
  const { messages } = await getRequestMessages();

  return (
    <section
      className="mx-auto w-full max-w-2xl space-y-6"
      aria-labelledby="account-security-title"
    >
      <Link className="text-sm underline" href="/account">
        {messages.backToAccount}
      </Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-bold" id="account-security-title">
          {messages.accountSecurity}
        </h1>
        <p className="text-muted">{messages.accountSecurityDescription}</p>
      </header>
      <div className="border-border bg-surface space-y-4 rounded-xl border p-6">
        <h2 className="text-xl font-semibold">{messages.passwordRecovery}</h2>
        <p className="text-muted">{messages.passwordRecoveryDescription}</p>
        <Link
          className="bg-accent inline-flex rounded-md px-4 py-3 font-semibold text-white"
          href="/auth/recovery"
        >
          {messages.passwordRecovery}
        </Link>
      </div>
    </section>
  );
}
