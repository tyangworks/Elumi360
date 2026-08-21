"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { requestPasswordRecovery } from "../actions";
import { idleAuthState, type AuthActionState } from "../errors";
import { localizeMessage, type Messages } from "@/lib/i18n/messages";

export function RecoveryForm({ messages }: { messages: Messages }) {
  const [state, setState] = useState<AuthActionState>(idleAuthState);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const email = new FormData(event.currentTarget).get("email");
        startTransition(async () =>
          setState(await requestPasswordRecovery(email)),
        );
      }}
    >
      <label className="block space-y-1" htmlFor="recovery-email">
        <span>{messages.email}</span>
        <Input
          id="recovery-email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
      </label>
      {state.fieldErrors?.email?.[0] ? (
        <p className="text-danger text-sm" role="alert">
          {localizeMessage(state.fieldErrors.email[0], messages)}
        </p>
      ) : null}
      {state.message ? (
        <p
          className="text-muted text-sm"
          role={state.status === "success" ? "status" : "alert"}
        >
          {state.message ===
          "If that email is registered, recovery instructions were sent."
            ? messages.recoverySent
            : messages.authUnavailable}
        </p>
      ) : null}
      <button
        className="bg-accent text-background min-h-10 w-full rounded-md px-4 py-2 font-semibold"
        disabled={pending}
        type="submit"
      >
        {messages.sendRecovery}
      </button>
    </form>
  );
}
