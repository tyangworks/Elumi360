"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { signUpWithEmailPassword } from "../actions";
import { idleAuthState, type AuthActionState } from "../errors";
import { signUpPayloadFromFormData } from "../payload";
import { SubmitButton } from "./submit-button";

export function SignUpForm({ next }: { next?: string }) {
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
        <FieldError message={state.fieldErrors?.email?.[0]} />
        <label className="block space-y-1" htmlFor="sign-up-email">
          <span className="font-medium">Email</span>
          <input
            id="sign-up-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </label>
        <FieldError message={state.fieldErrors?.password?.[0]} />
        <label className="block space-y-1" htmlFor="sign-up-password">
          <span className="font-medium">Password</span>
          <input
            id="sign-up-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </label>
        <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
        <label className="block space-y-1" htmlFor="sign-up-confirm-password">
          <span className="font-medium">Confirm password</span>
          <input
            id="sign-up-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            className="w-full rounded-md border px-3 py-2"
          />
        </label>
        <GlobalError state={state} />
        <SubmitButton pending={pending}>Create account</SubmitButton>
      </div>
      <p className="text-sm text-slate-600">
        Already have an account?{" "}
        <Link className="underline" href="/sign-in">
          Sign in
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

function GlobalError({ state }: { state: AuthActionState }) {
  return state.message ? (
    <p className="text-sm text-red-700" role="alert">
      {state.message}
    </p>
  ) : null;
}
