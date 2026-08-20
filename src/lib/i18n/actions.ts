"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";

import { LOCALE_COOKIE, localeFromUnknown } from "./locales";

export async function setLocale(formData: FormData): Promise<never> {
  const locale = localeFromUnknown(formData.get("locale"));
  const next = getSafeInternalRedirectPath(formData.get("next"), "/");
  (await cookies()).set(LOCALE_COOKIE, locale, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect(next);
}
