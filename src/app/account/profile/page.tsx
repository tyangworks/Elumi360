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
    <section className="space-y-6" aria-labelledby="profile-title">
      <div className="dashboard-card space-y-1 p-6">
        <h1 className="text-2xl font-bold sm:text-3xl" id="profile-title">
          {messages.profile}
        </h1>
        <p className="text-muted text-sm">{messages.profileDescription}</p>
      </div>
      <div className="dashboard-card p-6">
        {!profile ? (
          <p role="alert">{messages.tryAgain}</p>
        ) : (
          <ProfileForm
            initialAddress={profile}
            email={claims.email}
            initialDisplayName={profile?.display_name ?? null}
            initialContactPhone={profile?.contact_phone ?? null}
            initialPreferredLanguage={profile?.preferred_language ?? "en"}
            initialTimezone={profile?.timezone ?? "UTC"}
            messages={messages}
          />
        )}
      </div>
    </section>
  );
}
