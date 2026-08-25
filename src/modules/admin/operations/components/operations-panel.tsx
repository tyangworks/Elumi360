"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  getMessages,
  localizeMessage,
  type Messages,
} from "@/lib/i18n/messages";

import {
  publishProviderImportRecord,
  reviewProviderClaimRequest,
} from "../actions";
import {
  idleAdminOperationState,
  type AdminClaimReview,
  type AdminImportReview,
  type AdminOperationActionState,
} from "../types";

export function OperationsPanel({
  imports,
  claims,
  messages = getMessages("en"),
}: {
  imports: readonly AdminImportReview[];
  claims: readonly AdminClaimReview[];
  messages?: Messages;
}) {
  const [state, setState] = useState<AdminOperationActionState>(
    idleAdminOperationState,
  );
  const [pending, startTransition] = useTransition();
  const run = (operation: Promise<AdminOperationActionState>) =>
    startTransition(async () => setState(await operation));

  return (
    <div className="space-y-8">
      {state.message ? (
        <p
          className="text-muted"
          role={state.status === "success" ? "status" : "alert"}
        >
          {localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <section
        aria-labelledby="admin-imports-title"
        id="imports"
        className="border-border bg-surface space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-accent text-xs font-bold tracking-[0.12em] uppercase">
              {messages.adminDataQuality}
            </p>
            <h2 className="mt-2 text-2xl font-medium" id="admin-imports-title">
              {messages.adminImports}
            </h2>
          </div>
          <span className="bg-surface-muted text-accent rounded-full px-3 py-1 text-xs">
            {imports.length}
          </span>
        </div>
        {imports.length === 0 ? (
          <p className="text-muted">{messages.adminImportsEmpty}</p>
        ) : (
          <ul className="space-y-3" aria-label={messages.adminImports}>
            {imports.map((item) => (
              <li className="border-border rounded-xl border p-4" key={item.id}>
                <p className="font-medium">
                  {item.normalized_name ?? messages.adminUnknownProvider}
                </p>
                <p className="text-muted text-sm">
                  {item.normalized_slug ?? item.source_record_id}
                </p>
                <p className="text-muted text-sm">
                  {item.source_key} · {item.source_run_id} · {item.status}
                </p>
                <Button
                  className="mt-3"
                  disabled={pending || !item.provider_id}
                  onClick={() => run(publishProviderImportRecord(item.id))}
                  type="button"
                >
                  {messages.adminPublish}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section
        aria-labelledby="admin-claims-title"
        id="claims"
        className="border-border bg-surface space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-accent text-xs font-bold tracking-[0.12em] uppercase">
              {messages.providerClaims}
            </p>
            <h2 className="mt-2 text-2xl font-medium" id="admin-claims-title">
              {messages.adminClaims}
            </h2>
          </div>
          <span className="bg-surface-muted text-accent rounded-full px-3 py-1 text-xs">
            {claims.length}
          </span>
        </div>
        {claims.length === 0 ? (
          <p className="text-muted">{messages.adminClaimsEmpty}</p>
        ) : (
          <ul className="space-y-3" aria-label={messages.adminClaims}>
            {claims.map((claim) => (
              <li
                className="border-border rounded-xl border p-4"
                key={claim.id}
                id={`claim-${claim.id}`}
                data-provider-id={claim.provider_id}
              >
                <details>
                  <summary className="cursor-pointer list-none">
                    <p className="font-medium">
                      {claim.provider?.name ?? messages.adminUnknownProvider}
                    </p>
                    <p className="text-muted text-sm">{claim.status}</p>
                  </summary>
                  <div className="mt-4 space-y-3 text-sm">
                    <p className="border-border rounded-lg border p-3">
                      {claim.relationship_declaration ??
                        messages.adminClaimReasonPlaceholder}
                    </p>
                    {claim.applicant_note ? (
                      <p>{claim.applicant_note}</p>
                    ) : null}
                    {claim.evidence.length ? (
                      <ul
                        aria-label={messages.adminClaimEvidence}
                        className="space-y-2"
                      >
                        {claim.evidence.map((item) => (
                          <li key={item.id}>
                            <a
                              className="underline"
                              href={item.signed_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {item.original_filename} (
                              {Math.ceil(item.size_bytes / 1024)} KB)
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted">
                        {messages.adminClaimEvidenceEmpty}
                      </p>
                    )}
                    <label className="block space-y-1">
                      <span>{messages.adminClaimReason}</span>
                      <textarea
                        className="border-border bg-background min-h-20 w-full rounded-lg border p-2"
                        id={`claim-reason-${claim.id}`}
                        placeholder={messages.adminClaimReasonPlaceholder}
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ["under_review", messages.adminClaimUnderReview],
                          [
                            "needs_information",
                            messages.adminClaimNeedsInformation,
                          ],
                          ["approve", messages.adminApprove],
                          ["reject", messages.adminReject],
                        ] as const
                      ).map(([decision, label]) => (
                        <Button
                          disabled={pending}
                          key={decision}
                          onClick={() =>
                            run(
                              reviewProviderClaimRequest(
                                claim.id,
                                decision,
                                (
                                  document.getElementById(
                                    `claim-reason-${claim.id}`,
                                  ) as HTMLTextAreaElement
                                )?.value || undefined,
                              ),
                            )
                          }
                          type="button"
                          variant={
                            decision === "approve" ? "default" : "outline"
                          }
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
