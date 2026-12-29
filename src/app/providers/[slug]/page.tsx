import { kinds, priceLabel, type Kind } from "@/modules/programs/offer";
import { DirectionsLink } from "@/components/shared/directions-link";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/shared/app-shell";
import { ErrorState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { signInPath } from "@/modules/auth/redirects";
import { getPublicProviderBySlug } from "@/modules/providers/server";
import {
  localizedProviderCategory,
  localizedProviderDescription,
  localizedProviderName,
} from "@/modules/providers/types";
import { getPublicLocations } from "@/modules/locations/server";
import { getPublicPrograms } from "@/modules/programs/server";
import { getPublicSessions } from "@/modules/sessions/server";
import { getPublicOccurrences } from "@/modules/occurrences/server";
import { getPublicOccurrenceInventory } from "@/modules/inventory/server";
import { hasCurrentProviderMembership } from "@/modules/providers/server/membership";
import { isProviderFavorited } from "@/modules/families/server";
import { FavoriteButton } from "@/modules/families/components/favorite-button";

import { getPublicProviderReviews } from "@/modules/reviews/server";
import { ReviewForm } from "@/modules/reviews/components/review-form";
import { InquiryForm } from "@/modules/inquiries/components/inquiry-form";

const socialLabels: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
};

function publicSocialLinks(value: unknown): readonly [string, string][] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [];
  }
  return Object.entries(value).filter(
    ([key, url]) =>
      key in socialLabels &&
      typeof url === "string" &&
      /^https?:\/\/[^\s]+$/u.test(url),
  ) as [string, string][];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { messages } = await getRequestMessages();
  const result = await getPublicProviderBySlug((await params).slug);
  const locale = (await getRequestMessages()).locale;
  return {
    title:
      result.status === "found"
        ? `${localizedProviderName(result.provider, locale)} | Elumi360`
        : result.status === "not_found"
          ? messages.providerNotFound
          : messages.pageLoadError,
  };
}

export default async function ProviderDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { locale, messages } = await getRequestMessages();
  const result = await getPublicProviderBySlug((await params).slug);
  if (result.status === "not_found") notFound();

  if (result.status === "error") {
    return (
      <AppShell locale={locale} messages={messages}>
        <section
          className="mx-auto w-full max-w-2xl"
          aria-labelledby="provider-error-title"
        >
          <ErrorState title={messages.pageLoadError} messages={messages} />
        </section>
      </AppShell>
    );
  }

  const provider = result.provider;
  const [
    locations,
    programs,
    sessions,
    occurrences,
    publicInventory,
    claims,
    reviewsData,
    favorited,
  ] = await Promise.all([
    getPublicLocations(provider.id),
    getPublicPrograms(provider.id),
    getPublicSessions(provider.id),
    getPublicOccurrences(provider.id),
    getPublicOccurrenceInventory(provider.id),
    getVerifiedAuthClaims(),
    getPublicProviderReviews(provider.id),
    isProviderFavorited(provider.id),
  ]);
  let currentViewerIsProviderMember = false;
  try {
    currentViewerIsProviderMember = await hasCurrentProviderMembership(
      provider.id,
    );
  } catch {
    currentViewerIsProviderMember = false;
  }

  const requestTime = new Date().getTime();
  const byProgram = new Map(programs.programs.map((p) => [p.id, p]));
  const trialSessions = new Set(
    sessions.sessions
      .filter((s) => byProgram.get(s.program_id)?.course_kind === "trial")
      .map((s) => s.id),
  );
  const sessionFees = new Map(
    sessions.sessions.map((session) => {
      const p = byProgram.get(session.program_id);
      const zh = locale === "zh";
      const kind = p?.course_kind as Kind;
      const price = session.price_cents == null ? p : session;
      return [
        session.id,
        price
          ? [
              kinds[kind]?.[zh ? 0 : 1],
              p?.pack_size
                ? zh
                  ? p.pack_size + " 课时"
                  : p.pack_size + " lessons"
                : "",
              priceLabel(price, zh),
            ]
              .filter(Boolean)
              .join(" · ")
          : "",
      ];
    }),
  );
  const sessionNames = new Map(
    sessions.sessions.map((s) => [
      s.id,
      locale === "zh" ? s.title_zh : s.title_en,
    ]),
  );
  return (
    <AppShell authenticated={!!claims} locale={locale} messages={messages}>
      <article
        className="mx-auto w-full max-w-5xl space-y-6"
        aria-labelledby="provider-title"
      >
        <Link className="underline" href="/providers">
          {messages.providerBackToDirectory}
        </Link>
        <div className="border-border bg-surface rounded-2xl border shadow-sm">
          <div className="bg-surface-muted text-accent relative flex h-32 items-start justify-between overflow-hidden rounded-t-2xl p-6">
            {provider.cover_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="absolute inset-0 h-full w-full object-cover opacity-25"
                src={provider.cover_image_url}
                alt=""
              />
            ) : null}
            {provider.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="relative h-16 w-16 rounded-xl object-cover"
                src={provider.logo_url}
                alt=""
              />
            ) : (
              <span className="relative text-5xl" aria-hidden="true">
                ◎
              </span>
            )}
            <span className="border-border rounded-full border bg-white/70 px-3 py-1 text-xs">
              {localizedProviderCategory(provider, locale) ??
                messages.providers}
            </span>
          </div>
          <div className="p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-start">
              <div>
                <h1
                  id="provider-title"
                  className="text-3xl font-bold sm:text-4xl"
                >
                  {localizedProviderName(provider, locale)}
                </h1>
                {provider.alternate_name ? (
                  <p className="text-muted mt-2 text-sm">
                    {messages.providerAlternateName}: {provider.alternate_name}
                  </p>
                ) : null}
                <div className="text-muted mt-4 flex flex-wrap gap-3 text-sm">
                  {localizedProviderCategory(provider, locale) ? (
                    <span>{localizedProviderCategory(provider, locale)}</span>
                  ) : null}
                  {provider.locality ? <span>{provider.locality}</span> : null}
                  {provider.region ? <span>{provider.region}</span> : null}
                </div>
                {localizedProviderDescription(provider, locale) ? (
                  <section
                    className="mt-8 space-y-2"
                    aria-labelledby="provider-description"
                  >
                    <h2
                      id="provider-description"
                      className="text-lg font-semibold"
                    >
                      {messages.providerDescription}
                    </h2>
                    <p className="text-muted leading-7">
                      {localizedProviderDescription(provider, locale)}
                    </p>
                  </section>
                ) : null}
                {(provider.canonical_provider_types?.length ?? 0) > 0 ||
                (provider.canonical_activity_categories?.length ?? 0) > 0 ||
                provider.service_area ||
                provider.activity_types?.length ||
                provider.audience_age_min !== null ||
                provider.audience_age_max !== null ? (
                  <section
                    className="mt-8 space-y-3"
                    aria-labelledby="provider-audience"
                  >
                    <h2
                      id="provider-audience"
                      className="text-lg font-semibold"
                    >
                      {messages.providerAudience}
                    </h2>
                    {provider.service_area ? (
                      <p className="text-muted text-sm">
                        <strong className="text-foreground">
                          {messages.providerServiceArea}:{" "}
                        </strong>
                        {provider.service_area}
                      </p>
                    ) : null}
                    {(provider.canonical_provider_types?.length ?? 0) > 0 ? (
                      <p className="text-muted text-sm">
                        <strong className="text-foreground">
                          {messages.providerType}:{" "}
                        </strong>
                        {provider.canonical_provider_types
                          ?.map((item) =>
                            locale === "zh" ? item.name_zh : item.name_en,
                          )
                          .join(", ")}
                      </p>
                    ) : null}
                    {(provider.canonical_activity_categories?.length ?? 0) >
                    0 ? (
                      <p className="text-muted text-sm">
                        <strong className="text-foreground">
                          {messages.providerActivityCategory}:{" "}
                        </strong>
                        {provider.canonical_activity_categories
                          ?.map((item) =>
                            locale === "zh" ? item.name_zh : item.name_en,
                          )
                          .join(", ")}
                      </p>
                    ) : null}
                    {provider.activity_types?.length ? (
                      <p className="text-muted text-sm">
                        <strong className="text-foreground">
                          {messages.providerActivities}:{" "}
                        </strong>
                        {provider.activity_types.join(", ")}
                      </p>
                    ) : null}
                    {provider.audience_age_min !== null ||
                    provider.audience_age_max !== null ? (
                      <p className="text-muted text-sm">
                        {provider.audience_age_min ?? 0}–
                        {provider.audience_age_max ?? "∞"}
                      </p>
                    ) : null}
                  </section>
                ) : null}
                {provider.public_phone || provider.public_email ? (
                  <section
                    className="mt-8 space-y-3"
                    aria-labelledby="provider-contact"
                  >
                    <h2 id="provider-contact" className="text-lg font-semibold">
                      {messages.providerContact}
                    </h2>
                    {provider.public_phone ? (
                      <p className="text-sm">
                        <strong>{messages.providerPhone}: </strong>
                        <a
                          className="text-accent underline"
                          href={`tel:${provider.public_phone}`}
                        >
                          {provider.public_phone}
                        </a>
                      </p>
                    ) : null}
                    {provider.public_email ? (
                      <p className="text-sm">
                        <strong>{messages.providerEmail}: </strong>
                        <a
                          className="text-accent break-all underline"
                          href={`mailto:${provider.public_email}`}
                        >
                          {provider.public_email}
                        </a>
                      </p>
                    ) : null}
                  </section>
                ) : null}
                <section
                  className="mt-8 space-y-3"
                  aria-labelledby="provider-locations"
                >
                  <h2 id="provider-locations" className="text-lg font-semibold">
                    {messages.providerLocations}
                  </h2>
                  {locations.error ? (
                    <div className="space-y-2" role="alert">
                      <p className="text-danger text-sm">
                        {messages.providerLocationLoadError}
                      </p>
                      <Link
                        className="underline"
                        href={`/providers/${provider.slug}`}
                      >
                        {messages.tryAgain}
                      </Link>
                    </div>
                  ) : locations.locations.length === 0 &&
                    provider.public_address?.trim() ? (
                    <div>
                      <p>{provider.public_address}</p>
                      <DirectionsLink
                        label={messages.mapDirections}
                        address={{
                          address_line1: provider.public_address,
                          city: provider.locality,
                          region: provider.region,
                        }}
                      />
                    </div>
                  ) : locations.locations.length === 0 ? (
                    <p className="text-muted text-sm">
                      {messages.providerLocationsEmpty}
                    </p>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {locations.locations.map((location) => (
                        <li
                          className="border-border rounded-md border p-3 text-sm"
                          key={location.id}
                        >
                          <h3 className="font-semibold">{location.name}</h3>
                          <p className="text-muted">
                            {[
                              location.address_line1,
                              location.address_line2,
                              location.city,
                              location.region,
                              location.postal_code,
                              location.country,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                          <DirectionsLink
                            label={messages.mapDirections}
                            address={location}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section
                  className="mt-8 space-y-3"
                  aria-labelledby="provider-occurrences"
                >
                  <h2
                    id="provider-occurrences"
                    className="text-lg font-semibold"
                  >
                    {locale === "zh" ? "活动日期" : "Occurrences"}
                  </h2>
                  <p className="text-muted text-sm">
                    {locale === "zh"
                      ? "以下时间按上课地点的时区显示，请在下方选择场次。"
                      : "Times use the venue’s time zone. Select a session below."}
                  </p>
                  {occurrences.error ? (
                    <p className="text-danger text-sm" role="alert">
                      {messages.pageLoadError}
                    </p>
                  ) : occurrences.occurrences.length === 0 ? (
                    <p className="text-muted text-sm">
                      {locale === "zh"
                        ? "暂无已发布活动日期。"
                        : "No published occurrences yet."}
                    </p>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {occurrences.occurrences.map((occurrence) => (
                        <li
                          key={occurrence.id}
                          className="border-border rounded-md border p-4"
                        >
                          <p className="font-semibold">
                            {new Intl.DateTimeFormat(
                              locale === "zh" ? "zh-CN" : "en-CA",
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                                timeZone: occurrence.timezone,
                              },
                            ).format(new Date(occurrence.starts_at))}
                          </p>
                          <p className="text-muted mt-2 text-sm">
                            {occurrence.timezone}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section
                  className="mt-8 space-y-3"
                  aria-labelledby="provider-inventory"
                >
                  <h2 id="provider-inventory" className="text-lg font-semibold">
                    {locale === "zh" ? "选择场次与报名" : "Availability"}
                  </h2>
                  <p className="text-muted text-sm">
                    {locale === "zh"
                      ? "选择日期后填写报名信息。提交前可以核对时间、人数和费用。"
                      : "Select a date to review the schedule, participants and price before submitting."}
                  </p>
                  {publicInventory.error ? (
                    <p className="text-danger text-sm" role="alert">
                      {messages.pageLoadError}
                    </p>
                  ) : publicInventory.inventory.length === 0 ? (
                    <p className="text-muted text-sm">
                      {locale === "zh"
                        ? "暂无可报名场次。"
                        : "No availability data yet."}
                    </p>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {publicInventory.inventory.map((item) => (
                        <li
                          className="border-border rounded-md border p-4"
                          key={item.occurrence_id}
                        >
                          {sessionFees.get(item.session_id) && (
                            <p className="text-sm font-medium">
                              {sessionFees.get(item.session_id)}
                            </p>
                          )}
                          {sessionNames.has(item.session_id) ? (
                            <h3 className="text-accent mb-1 font-semibold">
                              {sessionNames.get(item.session_id)}
                            </h3>
                          ) : null}
                          <p className="font-semibold">
                            {new Intl.DateTimeFormat(
                              locale === "zh" ? "zh-CN" : "en-CA",
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                                timeZone: item.timezone,
                              },
                            ).format(new Date(item.starts_at))}
                          </p>
                          <p className="text-muted mt-2 text-sm">
                            {locale === "zh" ? "剩余" : "Remaining"}:{" "}
                            {item.remaining_capacity} / {item.capacity}
                          </p>
                          <p className="text-muted text-sm">{item.timezone}</p>
                          {item.status === "scheduled" &&
                          new Date(item.ends_at).getTime() > requestTime ? (
                            <Link
                              prefetch={false}
                              className="bg-accent mt-3 inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-semibold text-white dark:text-slate-950"
                              href={`/enroll/${item.occurrence_id}`}
                            >
                              {item.remaining_capacity === 0
                                ? locale === "zh"
                                  ? "查看候补"
                                  : "View waitlist"
                                : trialSessions.has(item.session_id)
                                  ? locale === "zh"
                                    ? "预约试听"
                                    : "Book trial"
                                  : locale === "zh"
                                    ? "立即报名"
                                    : "Enroll"}
                            </Link>
                          ) : (
                            <p className="text-muted mt-2">
                              {locale === "zh" ? "已结束" : "Ended"}
                            </p>
                          )}{" "}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section
                  className="mt-8 space-y-3"
                  aria-labelledby="provider-sessions"
                >
                  <h2 id="provider-sessions" className="text-lg font-semibold">
                    {locale === "zh" ? "场次" : "Sessions"}
                  </h2>
                  <p className="text-muted text-sm">
                    {locale === "zh"
                      ? "查看班次名称与学期信息。"
                      : "View session names and terms."}
                  </p>
                  {sessions.error ? (
                    <p className="text-danger text-sm" role="alert">
                      {messages.pageLoadError}
                    </p>
                  ) : sessions.sessions.length === 0 ? (
                    <p className="text-muted text-sm">
                      {locale === "zh"
                        ? "暂无已发布场次。"
                        : "No published sessions yet."}
                    </p>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {sessions.sessions.map((session) => (
                        <li
                          key={session.id}
                          className="border-border rounded-md border p-4"
                        >
                          <h3 className="font-semibold">
                            {locale === "zh"
                              ? session.title_zh
                              : session.title_en}
                          </h3>
                          {(
                            locale === "zh" ? session.term_zh : session.term_en
                          ) ? (
                            <p className="text-muted mt-2 text-sm">
                              {locale === "zh"
                                ? session.term_zh
                                : session.term_en}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                {provider.website_url ? (
                  <a
                    className="text-accent mt-6 inline-flex font-semibold underline"
                    href={provider.website_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {messages.providerWebsite} ↗
                  </a>
                ) : null}
                <section
                  className="mt-8 space-y-3"
                  aria-labelledby="provider-programs"
                >
                  <h2 id="provider-programs" className="text-lg font-semibold">
                    {locale === "zh" ? "课程" : "Programs"}
                  </h2>
                  {programs.error ? (
                    <p className="text-danger text-sm" role="alert">
                      {messages.pageLoadError}
                    </p>
                  ) : programs.programs.length === 0 ? (
                    <p className="text-muted text-sm">
                      {locale === "zh"
                        ? "暂无已发布课程。"
                        : "No published programs yet."}
                    </p>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {programs.programs.map((program) => (
                        <li
                          key={program.id}
                          className="border-border rounded-md border p-4"
                        >
                          <h3 className="font-semibold">
                            {locale === "zh"
                              ? program.title_zh
                              : program.title_en}
                          </h3>
                          {(
                            locale === "zh"
                              ? program.short_description_zh
                              : program.short_description_en
                          ) ? (
                            <p className="text-muted mt-2 text-sm">
                              {locale === "zh"
                                ? program.short_description_zh
                                : program.short_description_en}
                            </p>
                          ) : null}
                          {Array.isArray(program.media)
                            ? program.media.map((item) =>
                                typeof item === "object" &&
                                item !== null &&
                                "url" in item &&
                                typeof item.url === "string" ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    key={item.url}
                                    src={item.url}
                                    alt={
                                      locale === "zh"
                                        ? typeof item.alt_zh === "string"
                                          ? item.alt_zh
                                          : program.title_zh
                                        : typeof item.alt_en === "string"
                                          ? item.alt_en
                                          : program.title_en
                                    }
                                    className="mt-3 max-h-48 w-full rounded-md object-cover"
                                  />
                                ) : null,
                              )
                            : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                {publicSocialLinks(provider.social_links).length ? (
                  <nav
                    className="mt-6 flex flex-wrap gap-3 text-sm"
                    aria-label="Social links"
                  >
                    {publicSocialLinks(provider.social_links).map(
                      ([key, url]) => (
                        <a
                          key={key}
                          className="text-accent underline"
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {socialLabels[key]} ↗
                        </a>
                      ),
                    )}
                  </nav>
                ) : null}
                {provider.updated_at ? (
                  <p className="text-muted mt-6 text-xs">
                    {messages.providerLastUpdated}:{" "}
                    {new Intl.DateTimeFormat(
                      locale === "zh" ? "zh-CN" : locale,
                    ).format(new Date(provider.updated_at))}
                  </p>
                ) : null}
                <section
                  className="mt-8 space-y-4"
                  aria-labelledby="provider-reviews"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="provider-reviews" className="text-lg font-semibold">
                      {locale === "zh" ? "家长评价" : "Reviews"}
                    </h2>
                    {reviewsData.summary.reviewCount > 0 ? (
                      <span className="text-accent text-sm font-semibold">
                        ★ {reviewsData.summary.averageRating} (
                        {reviewsData.summary.reviewCount})
                      </span>
                    ) : null}
                  </div>
                  {reviewsData.reviews.length === 0 ? (
                    <p className="text-muted text-sm">
                      {locale === "zh"
                        ? "暂无评价，欢迎分享您的真实体验。"
                        : "No reviews yet."}
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {reviewsData.reviews.map((rev) => (
                        <li
                          key={rev.id}
                          className="border-border rounded-md border p-4 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <strong>{rev.title}</strong>
                            <span className="text-accent font-semibold">
                              {"★".repeat(rev.rating)}
                            </span>
                          </div>
                          <p className="text-muted mt-1">{rev.body}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  {claims ? (
                    <ReviewForm
                      providerId={provider.id}
                      providerSlug={provider.slug}
                      locale={locale}
                    />
                  ) : null}
                </section>
                {claims && !currentViewerIsProviderMember ? (
                  <section
                    className="mt-8 space-y-3"
                    aria-labelledby="provider-inquiry"
                  >
                    <h2 id="provider-inquiry" className="text-lg font-semibold">
                      {locale === "zh" ? "在线咨询机构" : "Ask this Provider"}
                    </h2>
                    <InquiryForm providerId={provider.id} locale={locale} />
                  </section>
                ) : null}
                {!currentViewerIsProviderMember ? (
                  <div className="bg-surface-muted mt-8 rounded-xl border-l-4 border-[#e5b34f] p-4">
                    <h2 className="text-base font-semibold">
                      {messages.claimReviewedTitle}
                    </h2>
                    <p className="text-muted mt-2 text-sm leading-6">
                      {messages.claimReviewedDescription}
                    </p>
                    <ol className="text-muted mt-4 grid gap-2 text-xs sm:grid-cols-3">
                      <li>
                        <strong className="text-accent mr-1">01</strong>
                        {messages.claimStepFind}
                      </li>
                      <li>
                        <strong className="text-accent mr-1">02</strong>
                        {messages.claimStepSignIn}
                      </li>
                      <li>
                        <strong className="text-accent mr-1">03</strong>
                        {messages.claimStepReview}
                      </li>
                    </ol>
                  </div>
                ) : null}
              </div>
              {!currentViewerIsProviderMember ? (
                <div className="flex flex-col gap-3 lg:min-w-48">
                  <Link
                    className="bg-accent hover:bg-accent-strong inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 py-2 text-sm font-semibold text-white"
                    href={
                      claims
                        ? `/provider/claims?provider=${provider.id}`
                        : signInPath(
                            undefined,
                            `/provider/claims?provider=${provider.id}`,
                          )
                    }
                  >
                    {messages.providerClaimAction}
                  </Link>
                  {claims ? (
                    <FavoriteButton
                      providerId={provider.id}
                      providerSlug={provider.slug}
                      initialFavorited={favorited}
                      locale={locale}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </article>
    </AppShell>
  );
}
