"use server";

import { redirect } from "next/navigation";

import {
  AUTH_MESSAGES,
  type AuthActionState,
  safeAuthErrorState,
  validationFieldErrors,
} from "./errors";
import { authLink, getSafeInternalRedirectPath } from "./redirects";
import type { SignInActionPayload, SignUpActionPayload } from "./payload";
import {
  parsePasswordRecoveryPayload,
  parsePasswordUpdatePayload,
  parseSignInPayload,
  parseSignUpPayload,
} from "./validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveBaseUrl } from "@/config/env/resolve";

function appOrigin() {
  return resolveBaseUrl({
    APP_BASE_URL: process.env.APP_BASE_URL,
    PORT: process.env.PORT,
    VERCEL_ENV: process.env.VERCEL_ENV,
    VERCEL_URL: process.env.VERCEL_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  }).origin;
}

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
    const callback = new URL("/auth/callback", appOrigin());
    callback.searchParams.set("next", nextValue(parsed.data.next));
    const { data, error } = await supabase.auth.signUp({
      ...(parsed.data.next
        ? { options: { emailRedirectTo: callback.toString() } }
        : {}),
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) return safeAuthErrorState(AUTH_MESSAGES.signupFailed);
    return {
      status: "success",
      redirectTo: data.session
        ? nextValue(parsed.data.next)
        : authLink("/sign-up/check-email", parsed.data.next),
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

export async function signInWithGoogle(
  next?: unknown,
): Promise<AuthActionState> {
  try {
    const callback = new URL("/auth/callback", appOrigin());
    callback.searchParams.set("next", nextValue(next));
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (error || !data.url)
      return safeAuthErrorState(AUTH_MESSAGES.oauthUnavailable);
    return { status: "success", redirectTo: data.url };
  } catch {
    return safeAuthErrorState(AUTH_MESSAGES.oauthUnavailable);
  }
}

export async function requestPasswordRecovery(
  email: unknown,
): Promise<AuthActionState> {
  const parsed = parsePasswordRecoveryPayload({ email });
  if (!parsed.success) return validationFieldErrors(parsed.error);
  try {
    const callback = new URL("/auth/callback", appOrigin());
    callback.searchParams.set("flow", "recovery");
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: callback.toString(),
    });
    return { status: "success", message: AUTH_MESSAGES.recoverySent };
  } catch {
    return safeAuthErrorState(AUTH_MESSAGES.unavailable);
  }
}

export async function updatePassword(
  payload: unknown,
): Promise<AuthActionState> {
  const parsed = parsePasswordUpdatePayload(payload);
  if (!parsed.success) return validationFieldErrors(parsed.error);
  try {
    const supabase = await createSupabaseServerClient();
    const { data: claims, error: claimsError } =
      await supabase.auth.getClaims();
    if (
      claimsError ||
      !claims?.claims ||
      typeof claims.claims.sub !== "string" ||
      claims.claims.sub.length === 0
    )
      return safeAuthErrorState(AUTH_MESSAGES.recoveryUnavailable);
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    if (error) return safeAuthErrorState(AUTH_MESSAGES.recoveryUnavailable);
    return { status: "success", message: AUTH_MESSAGES.passwordUpdated };
  } catch {
    return safeAuthErrorState(AUTH_MESSAGES.recoveryUnavailable);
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
