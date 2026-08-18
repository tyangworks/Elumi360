import Link from "next/link";
import { redirect } from "next/navigation";

import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getCurrentProfile } from "@/modules/profiles/server";
import { ProfileForm } from "@/modules/profiles/components/profile-form";

export default async function ProfilePage() {
  const { claims, profile } = await getCurrentProfile();
  if (!claims) {
    const next = encodeURIComponent(
      getSafeInternalRedirectPath("/account/profile", "/account"),
    );
    redirect(`/sign-in?next=${next}`);
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-16">
      <section className="space-y-6" aria-labelledby="profile-title">
        <div className="space-y-2">
          <Link className="text-sm underline" href="/account">
            Back to account
          </Link>
          <h1 className="text-3xl font-bold" id="profile-title">
            Profile
          </h1>
          <p className="text-slate-600">
            Manage the private display name used in your Elumi360 account.
          </p>
        </div>
        <ProfileForm
          email={claims.email}
          initialDisplayName={profile?.display_name ?? null}
        />
      </section>
    </main>
  );
}
