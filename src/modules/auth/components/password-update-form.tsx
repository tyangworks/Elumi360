"use client";

import { useState, useTransition } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { localizeMessage, type Messages } from "@/lib/i18n/messages";

import { updatePassword } from "../actions";

export function PasswordUpdateForm({ messages }: { messages: Messages }) {
  const [state, setState] = useState<
    Awaited<ReturnType<typeof updatePassword>>
  >({
    status: "idle",
  });
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () =>
          setState(
            await updatePassword({
              password: form.get("password"),
              confirmPassword: form.get("confirmPassword"),
            }),
          ),
        );
      }}
      noValidate
    >
      <Label className="block space-y-1" htmlFor="recovery-password">
        <span>{messages.password}</span>
        <Input
          id="recovery-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
      </Label>
      {state.fieldErrors?.password?.[0] ? (
        <p className="text-danger text-sm" role="alert">
          {localizeMessage(state.fieldErrors.password[0], messages)}
        </p>
      ) : null}
      <Label className="block space-y-1" htmlFor="recovery-confirm-password">
        <span>{messages.confirmPassword}</span>
        <Input
          id="recovery-confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
      </Label>
      {state.fieldErrors?.confirmPassword?.[0] ? (
        <p className="text-danger text-sm" role="alert">
          {localizeMessage(state.fieldErrors.confirmPassword[0], messages)}
        </p>
      ) : null}
      {state.message ? (
        <p
          className="text-danger text-sm"
          role={state.status === "success" ? "status" : "alert"}
        >
          {state.status === "success"
            ? messages.passwordUpdated
            : localizeMessage(state.message, messages)}
        </p>
      ) : null}
      <button
        className="bg-accent text-background min-h-10 w-full rounded-md px-4 py-2 font-semibold"
        disabled={pending}
        type="submit"
      >
        {messages.updatePassword}
      </button>
    </form>
  );
}
