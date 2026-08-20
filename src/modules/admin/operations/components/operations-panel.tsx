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
    <div className="space-y-10">
      {state.message ? (
        <p
          className="text-muted"
          role={state.status === "success" ? "status" : "alert"}
        >
          {localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <section aria-labelledby="admin-imports-title" className="space-y-4">
        <h2 className="text-xl font-semibold" id="admin-imports-title">
          {messages.adminImports}
        </h2>
        {imports.length === 0 ? (
          <p className="text-muted">{messages.adminImportsEmpty}</p>
        ) : (
          <ul className="space-y-3" aria-label={messages.adminImports}>
            {imports.map((item) => (
              <li
                className="border-border bg-surface rounded-xl border p-4"
                key={item.id}
              >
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
      <section aria-labelledby="admin-claims-title" className="space-y-4">
        <h2 className="text-xl font-semibold" id="admin-claims-title">
          {messages.adminClaims}
        </h2>
        {claims.length === 0 ? (
          <p className="text-muted">{messages.adminClaimsEmpty}</p>
        ) : (
          <ul className="space-y-3" aria-label={messages.adminClaims}>
            {claims.map((claim) => (
              <li
                className="border-border bg-surface rounded-xl border p-4"
                key={claim.id}
              >
                <p className="font-medium">
                  {claim.provider?.name ?? messages.adminUnknownProvider}
                </p>
                <p className="text-muted text-sm">
                  {claim.claimant_profile_id}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    disabled={pending}
                    onClick={() =>
                      run(reviewProviderClaimRequest(claim.id, "approve"))
                    }
                    type="button"
                  >
                    {messages.adminApprove}
                  </Button>
                  <Button
                    disabled={pending}
                    onClick={() =>
                      run(reviewProviderClaimRequest(claim.id, "reject"))
                    }
                    type="button"
                    variant="outline"
                  >
                    {messages.adminReject}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
