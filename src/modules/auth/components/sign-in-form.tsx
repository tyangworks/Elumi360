"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { signInWithEmailPassword } from "../actions";
import { idleAuthState } from "../errors";
import { signInPayloadFromFormData } from "../payload";
import { SubmitButton } from "./submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignInForm({ next }: { next?: string }) {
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
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        {state.fieldErrors?.email?.[0] ? (
          <p className="text-sm text-red-700" role="alert">
            {state.fieldErrors.email[0]}
          </p>
        ) : null}
        <Label className="block space-y-1" htmlFor="sign-in-email">
          <span>Email</span>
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
            {state.fieldErrors.password[0]}
          </p>
        ) : null}
        <Label className="block space-y-1" htmlFor="sign-in-password">
          <span>Password</span>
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
            {state.message}
          </p>
        ) : null}
        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </div>
      <p className="text-muted text-sm">
        Need an account?{" "}
        <Link className="underline" href="/sign-up">
          Create one
        </Link>
      </p>
    </form>
  );
}
