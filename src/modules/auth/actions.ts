"use server";

import { redirect } from "next/navigation";

import {
  AUTH_MESSAGES,
  type AuthActionState,
  safeAuthErrorState,
  validationFieldErrors,
} from "./errors";
import { getSafeInternalRedirectPath } from "./redirects";
import type { SignInActionPayload, SignUpActionPayload } from "./payload";
import { parseSignInPayload, parseSignUpPayload } from "./validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function nextValue(next: unknown) {
  return getSafeInternalRedirectPath(next, "/account");
}

export async function signUpWithEmailPassword(
  payload: SignUpActionPayload,
): Promise<AuthActionState> {
  const parsed = parseSignUpPayload(payload);
  if (!parsed.success) return validationFieldErrors(parsed.error);

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) return safeAuthErrorState(AUTH_MESSAGES.signupFailed);
    return {
      status: "success",
      redirectTo: data.session
        ? nextValue(parsed.data.next)
        : "/sign-up/check-email",
    };
  } catch {
    return safeAuthErrorState(AUTH_MESSAGES.unavailable);
  }
}

export async function signInWithEmailPassword(
  payload: SignInActionPayload,
): Promise<AuthActionState> {
  const parsed = parseSignInPayload(payload);
  if (!parsed.success) return validationFieldErrors(parsed.error);

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) return safeAuthErrorState(AUTH_MESSAGES.invalidCredentials);
    return { status: "success", redirectTo: nextValue(parsed.data.next) };
  } catch {
    return safeAuthErrorState(AUTH_MESSAGES.unavailable);
  }
}

export async function signOutCurrentSession(): Promise<never> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" });
  } finally {
    redirect("/sign-in");
  }
}
