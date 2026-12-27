"use client";

import Link from "next/link";
import { authLink } from "../redirects";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { signUpWithEmailPassword } from "../actions";
import { idleAuthState, type AuthActionState } from "../errors";
import { signUpPayloadFromFormData } from "../payload";
import { SubmitButton } from "./submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getMessages,
  localizeMessage,
  type Messages,
} from "@/lib/i18n/messages";

export function SignUpForm({
  next,
  messages = getMessages("en"),
}: {
  next?: string;
  messages?: Messages;
}) {
  const router = useRouter();
  const [state, setState] = useState(idleAuthState);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = signUpPayloadFromFormData(
      new FormData(event.currentTarget),
    );
    startTransition(async () => {
      const result = await signUpWithEmailPassword(payload);
      setState(result);
      if (result.status === "success" && result.redirectTo) {
        router.push(result.redirectTo);
      }
    });
  }
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <FieldError
          message={localizeMessage(state.fieldErrors?.email?.[0], messages)}
        />
        <Label className="block space-y-1" htmlFor="sign-up-email">
          <span>{messages.email}</span>
          <Input
            id="sign-up-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </Label>
        <FieldError
          message={localizeMessage(state.fieldErrors?.password?.[0], messages)}
        />
        <Label className="block space-y-1" htmlFor="sign-up-password">
          <span>{messages.password}</span>
          <Input
            id="sign-up-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </Label>
        <FieldError
          message={localizeMessage(
            state.fieldErrors?.confirmPassword?.[0],
            messages,
          )}
        />
        <Label className="block space-y-1" htmlFor="sign-up-confirm-password">
          <span>{messages.confirmPassword}</span>
          <Input
            id="sign-up-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </Label>
        <GlobalError state={state} messages={messages} />
        <SubmitButton pending={pending}>
          {messages.createAccountAction}
        </SubmitButton>
      </div>
      <p className="text-muted text-sm">
        {messages.alreadyAccount}{" "}
        <Link className="underline" href={authLink("/sign-in", next)}>
          {messages.signIn}
        </Link>
      </p>
    </form>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="text-sm text-red-700" role="alert">
      {message}
    </p>
  ) : null;
}

function GlobalError({
  state,
  messages,
}: {
  state: AuthActionState;
  messages: Messages;
}) {
  return state.message ? (
    <p className="text-sm text-red-700" role="alert">
      {localizeMessage(state.message, messages)}
    </p>
  ) : null;
}
