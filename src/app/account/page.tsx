import { redirect } from "next/navigation";

import { signOutCurrentSession } from "@/modules/auth/actions";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getCurrentProfile } from "@/modules/profiles/server";
import Link from "next/link";

export default async function AccountPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount");
  const { profile } = await getCurrentProfile();

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6 py-16">
      <section className="space-y-4" aria-labelledby="account-title">
        <h1 id="account-title" className="text-3xl font-bold">
          Your account
        </h1>
        <p>You are signed in.</p>
        {profile?.display_name ? <p>{profile.display_name}</p> : null}
        {claims.email ? <p className="text-slate-600">{claims.email}</p> : null}
        <Link className="underline" href="/account/profile">
          Edit profile
        </Link>
        <form action={signOutCurrentSession}>
          <button
            className="rounded-md bg-slate-900 px-4 py-2 font-semibold text-white"
            type="submit"
          >
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
