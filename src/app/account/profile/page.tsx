import Link from "next/link";
import { redirect } from "next/navigation";

import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getCurrentProfile } from "@/modules/profiles/server";
import { ProfileForm } from "@/modules/profiles/components/profile-form";
import { getRequestMessages } from "@/lib/i18n/server";

export default async function ProfilePage() {
  const { claims, profile } = await getCurrentProfile();
  if (!claims) {
    const next = encodeURIComponent(
      getSafeInternalRedirectPath("/account/profile", "/account"),
    );
    redirect(`/sign-in?next=${next}`);
  }
  const { messages } = await getRequestMessages();

  return (
    <section
      className="mx-auto w-full max-w-2xl space-y-6"
      aria-labelledby="profile-title"
    >
      <div className="space-y-2">
        <Link className="text-sm underline" href="/account">
          {messages.backToAccount}
        </Link>
        <h1 className="text-3xl font-bold" id="profile-title">
          {messages.profile}
        </h1>
        <p className="text-muted">{messages.profileDescription}</p>
      </div>
      <ProfileForm
        email={claims.email}
        initialDisplayName={profile?.display_name ?? null}
        initialContactPhone={profile?.contact_phone ?? null}
        initialPreferredLanguage={profile?.preferred_language ?? "en"}
        initialTimezone={profile?.timezone ?? "UTC"}
        messages={messages}
      />
    </section>
  );
}
