import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSafeInternalRedirectPath } from "@/modules/auth/redirects";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const flow = request.nextUrl.searchParams.get("flow");
  const isRecovery = flow === "recovery";
  const next = getSafeInternalRedirectPath(
    isRecovery
      ? "/auth/recovery/update"
      : request.nextUrl.searchParams.get("next"),
    isRecovery ? "/auth/recovery/update" : "/account",
  );
  if (!code) return failureResponse(request, isRecovery);
  const successResponse = NextResponse.redirect(new URL(next, request.url));
  try {
    const supabase = await createSupabaseServerClient(successResponse);
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return failureResponse(request, isRecovery);
    return successResponse;
  } catch {
    return failureResponse(request, isRecovery);
  }
}

function failureResponse(request: NextRequest, isRecovery: boolean) {
  return NextResponse.redirect(
    new URL(
      `/auth/error?code=${isRecovery ? "recovery_failed" : "oauth_failed"}`,
      request.url,
    ),
  );
}
