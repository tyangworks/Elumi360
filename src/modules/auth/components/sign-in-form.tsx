"use client";

import Link from "next/link";
import { authLink } from "../redirects";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { signInWithEmailPassword, signInWithGoogle } from "../actions";
import { idleAuthState } from "../errors";
import { signInPayloadFromFormData } from "../payload";
import { SubmitButton } from "./submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getMessages,
  localizeMessage,
  type Messages,
} from "@/lib/i18n/messages";

export function SignInForm({
  next,
  messages = getMessages("en"),
  googleOAuthEnabled = false,
}: {
  next?: string;
  messages?: Messages;
  googleOAuthEnabled?: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState(idleAuthState);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = signInPayloadFromFormData(
      new FormData(event.currentTarget),
    );
    startTransition(async () => {
      const result = await signInWithEmailPassword(payload);
      setState(result);
      if (result.status === "success" && result.redirectTo) {
        router.push(result.redirectTo);
      }
    });
  }
  function handleGoogleSignIn() {
    startTransition(async () => {
      const result = await signInWithGoogle(next);
      setState(result);
      if (result.status === "success" && result.redirectTo)
        window.location.assign(result.redirectTo);
    });
  }
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        {googleOAuthEnabled ? (
          <button
            type="button"
            className="border-border mb-4 min-h-10 w-full rounded-md border px-4 py-2 font-medium"
            onClick={handleGoogleSignIn}
            disabled={pending}
          >
            {messages.googleSignIn}
          </button>
        ) : null}
        {state.fieldErrors?.email?.[0] ? (
          <p className="text-sm text-red-700" role="alert">
            {localizeMessage(state.fieldErrors.email[0], messages)}
          </p>
        ) : null}
        <Label className="block space-y-1" htmlFor="sign-in-email">
          <span>{messages.email}</span>
          <Input
            id="sign-in-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </Label>
        {state.fieldErrors?.password?.[0] ? (
          <p className="text-sm text-red-700" role="alert">
            {localizeMessage(state.fieldErrors.password[0], messages)}
          </p>
        ) : null}
        <Label className="block space-y-1" htmlFor="sign-in-password">
          <span>{messages.password}</span>
          <Input
            id="sign-in-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </Label>
        {state.message ? (
          <p className="text-sm text-red-700" role="alert">
            {localizeMessage(state.message, messages)}
          </p>
        ) : null}
        <SubmitButton pending={pending}>{messages.signIn}</SubmitButton>
      </div>
      <p className="text-muted text-sm">
        {messages.needAccount}{" "}
        <Link className="underline" href={authLink("/sign-up", next)}>
          {messages.createAccount}
        </Link>
      </p>
      <Link className="text-muted text-sm underline" href="/auth/recovery">
        {messages.forgotPassword}
      </Link>
    </form>
  );
}
