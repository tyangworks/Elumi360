import { notFound, redirect } from "next/navigation";

import { AppShell } from "@/components/shared/app-shell";
import { ErrorState } from "@/components/shared/status";
import { getRequestMessages } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n/messages";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { hasCurrentPlatformRole } from "@/modules/authorization/server/has-current-platform-role";
import { getAdminAuditEvents } from "@/modules/admin/audit/server";

function recoveryGuidance(outcome: string, messages: Messages) {
  switch (outcome) {
    case "duplicate":
      return messages.adminAuditRecoveryDuplicate;
    case "invalid":
      return messages.adminAuditRecoveryInvalid;
    case "failed":
    case "rejected":
      return messages.adminAuditRecoveryFailed;
    case "success":
      return messages.adminAuditRecoverySuccess;
    default:
      return messages.adminAuditRecovery;
  }
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{
    action?: string;
    target?: string;
    outcome?: string;
    correlation?: string;
  }>;
}) {
  const claims = await getVerifiedAuthClaims();
  if (!claims)
    redirect(
      `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath("/admin/audit", "/account"))}`,
    );
  if (!(await hasCurrentPlatformRole("admin"))) notFound();
  const { locale, messages } = await getRequestMessages();
  const params = await searchParams;
  const result = await getAdminAuditEvents(
    params.action,
    params.target,
    params.outcome,
    params.correlation,
  );
  return (
    <AppShell authenticated isAdmin locale={locale} messages={messages}>
      <section
        className="mx-auto w-full max-w-6xl space-y-6"
        aria-labelledby="audit-title"
      >
        <header>
          <p className="text-accent text-xs font-bold tracking-[0.16em] uppercase">
            {messages.adminWorkspace}
          </p>
          <h1 id="audit-title" className="mt-2 text-4xl font-medium">
            {messages.adminAuditTitle}
          </h1>
          <p className="text-muted mt-2">{messages.adminAuditDescription}</p>
        </header>
        <form
          className="border-border bg-surface grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-5"
          method="get"
        >
          <select
            aria-label={messages.adminAuditAction}
            name="action"
            defaultValue={params.action ?? ""}
            className="border-border min-h-10 rounded-md border px-3"
          >
            <option value="">{messages.adminAuditAction}</option>
            <option value="create">create</option>
            <option value="update">update</option>
            <option value="status_change">status_change</option>
            <option value="import">import</option>
            <option value="claim_review">claim_review</option>
          </select>
          <select
            aria-label={messages.adminAuditTarget}
            name="target"
            defaultValue={params.target ?? ""}
            className="border-border min-h-10 rounded-md border px-3"
          >
            <option value="">{messages.adminAuditTarget}</option>
            <option value="provider">provider</option>
            <option value="import_batch">import_batch</option>
            <option value="import_record">import_record</option>
            <option value="claim">claim</option>
            <option value="membership">membership</option>
          </select>
          <select
            aria-label={messages.adminAuditOutcome}
            name="outcome"
            defaultValue={params.outcome ?? ""}
            className="border-border min-h-10 rounded-md border px-3"
          >
            <option value="">{messages.adminAuditOutcome}</option>
            <option value="success">success</option>
            <option value="duplicate">duplicate</option>
            <option value="invalid">invalid</option>
            <option value="failed">failed</option>
            <option value="rejected">rejected</option>
          </select>
          <input
            aria-label={messages.adminAuditCorrelation}
            name="correlation"
            defaultValue={params.correlation ?? ""}
            placeholder={messages.adminAuditCorrelation}
            className="border-border min-h-10 rounded-md border px-3"
          />
          <button
            className="bg-accent min-h-10 rounded-md px-4 font-semibold text-white"
            type="submit"
          >
            {messages.providerApplyFilters}
          </button>
        </form>
        {result.error ? (
          <ErrorState title={messages.adminAuditError} messages={messages} />
        ) : (
          <div className="grid gap-3">
            {result.events.map((event) => (
              <article
                key={event.id}
                className="border-border bg-surface rounded-xl border p-4"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong>{event.action}</strong>
                  <time dateTime={event.created_at}>
                    {new Date(event.created_at).toLocaleString(locale)}
                  </time>
                </div>
                <p className="text-muted mt-1 text-sm">
                  {event.target_type}
                  {event.target_id ? ` · ${event.target_id}` : ""} ·{" "}
                  {event.outcome}
                </p>
                <p className="text-muted mt-1 text-xs">
                  {messages.adminAuditActor}:{" "}
                  {event.actor_profile_id ?? messages.adminAuditSystem} ·{" "}
                  {event.correlation_id}
                </p>
                <p className="mt-3 text-sm">
                  <strong>{messages.adminAuditSummary}:</strong>{" "}
                  {JSON.stringify(event.summary)}
                </p>
                <p className="text-muted mt-1 text-sm">
                  <strong>{messages.adminAuditRecoveryLabel}:</strong>{" "}
                  {recoveryGuidance(event.outcome, messages)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
