import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";

const supportedTypes = new Set(["email", "signup"]);

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const next = getSafeInternalRedirectPath(
    request.nextUrl.searchParams.get("next"),
    "/account",
  );

  if (!tokenHash || !type || !supportedTypes.has(type)) {
    return NextResponse.redirect(
      new URL("/auth/error?code=confirmation_failed", request.url),
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "email" | "signup",
    });
    if (error)
      return NextResponse.redirect(
        new URL("/auth/error?code=confirmation_failed", request.url),
      );
    return NextResponse.redirect(new URL(next, request.url));
  } catch {
    return NextResponse.redirect(
      new URL("/auth/error?code=confirmation_failed", request.url),
    );
  }
}
