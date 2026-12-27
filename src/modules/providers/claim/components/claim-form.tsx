"use client";

import { useRef, useState, useTransition } from "react";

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
  const [relationship, setRelationship] = useState("");
  const [evidence, setEvidence] = useState<File | null>(null);
  const [clientError, setClientError] = useState("");
  const evidenceInput = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (
          pending ||
          state.status === "success" ||
          state.status === "duplicate"
        )
          return;
        const form = new FormData(event.currentTarget);
        const declaration = String(
          form.get("relationship_explanation") ?? "",
        ).trim();
        if (declaration.length < 10) {
          setClientError(messages.providerClaimMinimum);
          return;
        }
        setClientError("");
        startTransition(async () => {
          try {
            setState(
              await submitProviderClaim(
                providerId,
                `${relationship}: ${declaration}`,
                evidence,
              ),
            );
          } catch {
            setState({
              status: "error",
              message: "We could not submit the Provider claim.",
            });
          }
        });
      }}
    >
      <p className="text-muted text-sm">{messages.providerClaimRequirements}</p>
      <label
        className="mt-4 block space-y-2 text-sm"
        htmlFor="claim-relationship"
      >
        <span>{messages.providerClaimRelationship}</span>
        <select
          className="border-border bg-background min-h-11 w-full rounded-xl border p-3"
          id="claim-relationship"
          name="relationship"
          onChange={(event) => setRelationship(event.target.value)}
          required
          value={relationship}
        >
          <option value="">{messages.providerClaimRelationship}</option>
          <option value={messages.providerClaimRelationshipOwner}>
            {messages.providerClaimRelationshipOwner}
          </option>
          <option value={messages.providerClaimRelationshipFounder}>
            {messages.providerClaimRelationshipFounder}
          </option>
          <option value={messages.providerClaimRelationshipManager}>
            {messages.providerClaimRelationshipManager}
          </option>
          <option value={messages.providerClaimRelationshipEmployee}>
            {messages.providerClaimRelationshipEmployee}
          </option>
          <option value={messages.providerClaimRelationshipRepresentative}>
            {messages.providerClaimRelationshipRepresentative}
          </option>
          <option value={messages.providerClaimRelationshipOther}>
            {messages.providerClaimRelationshipOther}
          </option>
        </select>
      </label>
      <label
        className="block space-y-2 text-sm"
        htmlFor="relationship-explanation"
      >
        <span>{messages.providerClaimDeclaration}</span>
        <textarea
          className="border-border bg-background min-h-28 w-full rounded-xl border p-3"
          id="relationship-explanation"
          name="relationship_explanation"
          minLength={10}
          maxLength={2000}
          required
        />
      </label>
      <label className="mt-4 block space-y-2 text-sm" htmlFor="claim-evidence">
        <span>{messages.providerClaimEvidence}</span>
        <input
          ref={evidenceInput}
          accept="application/pdf,image/jpeg,image/png"
          className="block min-h-11 w-full text-sm"
          id="claim-evidence"
          name="evidence"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            if (
              file &&
              (!["application/pdf", "image/jpeg", "image/png"].includes(
                file.type,
              ) ||
                file.size > 5 * 1024 * 1024)
            ) {
              setEvidence(null);
              setClientError(messages.providerClaimEvidenceInvalid);
              event.currentTarget.value = "";
              return;
            }
            setClientError("");
            setEvidence(file);
          }}
          type="file"
        />
      </label>
      {evidence ? (
        <div className="border-border flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
          <span>
            {messages.providerClaimEvidenceSelected}: {evidence.name}
          </span>
          <button
            className="underline"
            onClick={() => {
              setEvidence(null);
              if (evidenceInput.current) evidenceInput.current.value = "";
            }}
            type="button"
          >
            {messages.providerClaimRemoveEvidence}
          </button>
        </div>
      ) : null}
      {clientError ? (
        <p className="text-danger text-sm" role="alert">
          {clientError}
        </p>
      ) : null}
      {state.message ? (
        <p
          className="text-muted mb-3 text-sm"
          role={state.status === "error" ? "alert" : "status"}
        >
          {localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <Button
        disabled={
          pending || state.status === "success" || state.status === "duplicate"
        }
        type="submit"
      >
        {pending ? messages.saving : messages.providerClaimAction}
      </Button>
      <p className="text-muted mt-3 text-sm">
        {messages.providerClaimApplicationNotice}
      </p>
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
        if (
          pending ||
          state.status === "success" ||
          state.status === "duplicate"
        )
          return;
        const form = new FormData(event.currentTarget);
        const file = form.get("evidence");
        startTransition(async () => {
          try {
            setState(
              await resubmitProviderClaim(
                claimId,
                form.get("relationship_declaration"),
                form.get("applicant_note"),
                file instanceof File && file.size > 0 ? file : null,
              ),
            );
          } catch {
            setState({
              status: "error",
              message: "We could not submit the Provider claim.",
            });
          }
        });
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
      <Button
        disabled={
          pending || state.status === "success" || state.status === "duplicate"
        }
        type="submit"
      >
        {pending ? messages.saving : messages.providerClaimResubmit}
      </Button>
    </form>
  );
}
