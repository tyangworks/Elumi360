import type { NextRequest } from "next/server";

import { updateSupabaseAuthSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSupabaseAuthSession(request);
}

export const config = {
  matcher: [
    "/account/:path*",
    "/provider/:path*",
    "/sign-in",
    "/sign-up/:path*",
    "/auth/:path*",
  ],
};
