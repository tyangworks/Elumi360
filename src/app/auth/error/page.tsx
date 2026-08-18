import Link from "next/link";

import { AuthShell } from "@/modules/auth/components/auth-shell";

const messages: Record<string, string> = {
  confirmation_failed: "That confirmation link is invalid or has expired.",
  invalid_request: "That authentication request could not be completed.",
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  return (
    <AuthShell title="Authentication issue">
      <div className="space-y-4">
        <p>{messages[code ?? ""] ?? messages.invalid_request}</p>
        <Link className="underline" href="/sign-in">
          Return to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
