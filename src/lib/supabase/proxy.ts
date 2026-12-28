import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSupabasePublicConfig } from "@/config/env/public";
import type { Database } from "@/types/database.types";
import {
  businessTarget,
  isBusinessTarget,
  workspaceTarget,
  authLink,
} from "@/modules/auth/redirects";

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
  const businessLogin =
    pathname === "/provider/sign-in" || pathname === "/provider/sign-up";
  const guestLogin = pathname === "/sign-in" || pathname === "/sign-up";
  const next = request.nextUrl.searchParams.get("next");
  const here = pathname + request.nextUrl.search;
  const target = businessLogin ? businessTarget(next) : workspaceTarget(next);
  let destination: string | undefined;
  if (pathname === "/account/provider-claims") {
    const updated = workspaceTarget(here);
    destination = claims?.sub ? updated : authLink("/sign-in", updated);
  } else if (businessLogin || guestLogin) {
    if (claims?.sub) destination = target;
    else if (guestLogin && isBusinessTarget(target))
      destination = authLink(
        pathname === "/sign-up" ? "/sign-up" : "/sign-in",
        target,
      );
  } else if (!claims?.sub && /^\/(account|provider)(\/|$)/.test(pathname)) {
    destination = authLink("/sign-in", here);
  }
  if (destination) {
    const redirectResponse = NextResponse.redirect(
      new URL(destination, request.url),
    );
    copyResponseCookies(response, redirectResponse);
    return redirectResponse;
  }
  return response;
}
