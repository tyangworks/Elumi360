import "server-only";

import { cookies, headers } from "next/headers";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  localeFromAcceptLanguage,
  localeFromUnknown,
  type Locale,
} from "./locales";
import { getMessages, type Messages } from "./messages";

export async function getRequestLocale(): Promise<Locale> {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (cookieLocale) return localeFromUnknown(cookieLocale);
  return localeFromAcceptLanguage((await headers()).get("accept-language"));
}

export async function getRequestMessages(): Promise<{
  locale: Locale;
  messages: Messages;
}> {
  const locale = await getRequestLocale();
  return { locale, messages: getMessages(locale) };
}

export function getDefaultLocale(): Locale {
  return DEFAULT_LOCALE;
}
