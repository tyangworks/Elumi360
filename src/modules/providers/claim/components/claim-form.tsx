"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  getMessages,
  localizeMessage,
  type Messages,
} from "@/lib/i18n/messages";

import { submitProviderClaim } from "../actions";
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
        startTransition(async () =>
          setState(await submitProviderClaim(providerId)),
        );
      }}
    >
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
