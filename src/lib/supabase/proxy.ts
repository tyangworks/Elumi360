import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSupabasePublicConfig } from "@/config/env/public";
import type { Database } from "@/types/database.types";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";

function copyResponseCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
}

export async function updateSupabaseAuthSession(request: NextRequest) {
  const config = getSupabasePublicConfig();
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    config.url,
    config.publishableKey,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const pathname = request.nextUrl.pathname;
  const isProtected =
    pathname === "/account" || pathname.startsWith("/account/");
  const isGuestAuth = pathname === "/sign-in" || pathname === "/sign-up";

  if (!claims?.sub && isProtected) {
    const redirectResponse = NextResponse.redirect(
      new URL(
        `/sign-in?next=${encodeURIComponent(getSafeInternalRedirectPath(`${pathname}${request.nextUrl.search}`, "/account"))}`,
        request.url,
      ),
    );
    copyResponseCookies(response, redirectResponse);
    return redirectResponse;
  }

  if (claims?.sub && isGuestAuth) {
    const redirectResponse = NextResponse.redirect(
      new URL("/account", request.url),
    );
    copyResponseCookies(response, redirectResponse);
    return redirectResponse;
  }

  return response;
}
