import Link from "next/link";

import { AuthShell } from "@/modules/auth/components/auth-shell";

export default function CheckEmailPage() {
  return (
    <AuthShell title="Check your email">
      <div className="space-y-4">
        <p>Check your email to continue setting up your account.</p>
        <Link className="underline" href="/sign-in">
          Return to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
