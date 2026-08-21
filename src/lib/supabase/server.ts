import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import { getSupabasePublicConfig } from "@/config/env/public";
import type { Database } from "@/types/database.types";

export async function createSupabaseServerClient(response?: NextResponse) {
  const cookieStore = await cookies();
  const config = getSupabasePublicConfig();

  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
            response?.cookies.set(name, value, options);
          });
        } catch {
          // Server Components cannot always write cookies. TASK-004 owns the refresh boundary.
        }
      },
    },
  });
}
