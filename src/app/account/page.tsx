import { redirect } from "next/navigation";

import { signOutCurrentSession } from "@/modules/auth/actions";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { getCurrentProfile } from "@/modules/profiles/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function AccountPage() {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) redirect("/sign-in?next=%2Faccount");
  const { profile } = await getCurrentProfile();

  return (
    <section
      className="mx-auto w-full max-w-2xl space-y-6"
      aria-labelledby="account-title"
    >
      <h1 id="account-title" className="text-3xl font-bold">
        Your account
      </h1>
      <p>You are signed in.</p>
      {profile?.display_name ? <p>{profile.display_name}</p> : null}
      {claims.email ? <p className="text-muted">{claims.email}</p> : null}
      <Link className="underline" href="/account/profile">
        Edit profile
      </Link>
      <form action={signOutCurrentSession}>
        <Button type="submit">Sign out</Button>
      </form>
    </section>
  );
}
