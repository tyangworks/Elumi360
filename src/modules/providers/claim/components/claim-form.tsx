"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  getMessages,
  localizeMessage,
  type Messages,
} from "@/lib/i18n/messages";

import { resubmitProviderClaim, submitProviderClaim } from "../actions";
import {
  idleProviderClaimState,
  type ProviderClaimActionState,
} from "../types";

export function ProviderClaimForm({
  providerId,
  messages = getMessages("en"),
}: {
  providerId: string;
  messages?: Messages;
}) {
  const [state, setState] = useState<ProviderClaimActionState>(
    idleProviderClaimState,
  );
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () =>
          setState(
            await submitProviderClaim(
              providerId,
              form.get("relationship_declaration"),
              form.get("evidence") instanceof File &&
                (form.get("evidence") as File).size > 0
                ? (form.get("evidence") as File)
                : null,
            ),
          ),
        );
      }}
    >
      <label
        className="block space-y-2 text-sm"
        htmlFor="relationship-declaration"
      >
        <span>{messages.providerClaimDeclaration}</span>
        <textarea
          className="border-border bg-background min-h-28 w-full rounded-xl border p-3"
          id="relationship-declaration"
          name="relationship_declaration"
          minLength={10}
          maxLength={2000}
          required
        />
      </label>
      <label className="mt-4 block space-y-2 text-sm" htmlFor="claim-evidence">
        <span>{messages.providerClaimEvidence}</span>
        <input
          accept="application/pdf,image/jpeg,image/png"
          className="block w-full text-sm"
          id="claim-evidence"
          name="evidence"
          type="file"
        />
      </label>
      {state.message ? (
        <p
          className="text-muted mb-3 text-sm"
          role={state.status === "error" ? "alert" : "status"}
        >
          {localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <Button disabled={pending || state.status === "success"} type="submit">
        {pending ? messages.saving : messages.providerClaimAction}
      </Button>
    </form>
  );
}

export function ProviderClaimResubmissionForm({
  claimId,
  declaration,
  messages = getMessages("en"),
}: {
  claimId: string;
  declaration: string;
  messages?: Messages;
}) {
  const [state, setState] = useState<ProviderClaimActionState>(
    idleProviderClaimState,
  );
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="border-border mt-4 space-y-3 rounded-xl border p-3"
      data-testid={`provider-claim-resubmission-${claimId}`}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const file = form.get("evidence");
        startTransition(async () =>
          setState(
            await resubmitProviderClaim(
              claimId,
              form.get("relationship_declaration"),
              form.get("applicant_note"),
              file instanceof File && file.size > 0 ? file : null,
            ),
          ),
        );
      }}
    >
      <p className="font-medium">{messages.providerClaimResubmit}</p>
      <label
        className="block space-y-1"
        htmlFor={`resubmit-declaration-${claimId}`}
      >
        <span>{messages.providerClaimDeclaration}</span>
        <textarea
          className="border-border bg-background min-h-24 w-full rounded-lg border p-2"
          defaultValue={declaration}
          id={`resubmit-declaration-${claimId}`}
          name="relationship_declaration"
          minLength={10}
          maxLength={2000}
          required
        />
      </label>
      <label className="block space-y-1" htmlFor={`resubmit-note-${claimId}`}>
        <span>{messages.providerClaimApplicantNote}</span>
        <textarea
          className="border-border bg-background min-h-20 w-full rounded-lg border p-2"
          id={`resubmit-note-${claimId}`}
          name="applicant_note"
          maxLength={2000}
        />
      </label>
      <label
        className="block space-y-1"
        htmlFor={`resubmit-evidence-${claimId}`}
      >
        <span>{messages.providerClaimEvidence}</span>
        <input
          accept="application/pdf,image/jpeg,image/png"
          id={`resubmit-evidence-${claimId}`}
          name="evidence"
          type="file"
        />
      </label>
      {state.message ? (
        <p
          className="text-muted text-sm"
          role={state.status === "error" ? "alert" : "status"}
        >
          {localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <Button disabled={pending || state.status === "success"} type="submit">
        {pending ? messages.saving : messages.providerClaimResubmit}
      </Button>
    </form>
  );
}
