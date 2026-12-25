import Link from "next/link";
import { redirect } from "next/navigation";

import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

export default async function AccountSecurityPage() {
  const claims = await getVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount%2Fsecurity");
  const { messages } = await getRequestMessages();

  return (
    <section className="space-y-6" aria-labelledby="account-security-title">
      <div className="dashboard-card space-y-1 p-6">
        <h1
          className="text-2xl font-bold sm:text-3xl"
          id="account-security-title"
        >
          {messages.accountSecurity}
        </h1>
        <p className="text-muted text-sm">
          {messages.accountSecurityDescription}
        </p>
      </div>
      <div className="dashboard-card space-y-4 p-6">
        <h2 className="text-lg font-bold">{messages.passwordRecovery}</h2>
        <p className="text-muted text-sm">
          {messages.passwordRecoveryDescription}
        </p>
        <Link
          className="bg-accent hover:bg-accent-strong inline-flex min-h-10 items-center rounded-lg px-4 py-2 text-sm font-semibold text-white"
          href="/auth/recovery"
        >
          {messages.passwordRecovery}
        </Link>
      </div>
    </section>
  );
}
