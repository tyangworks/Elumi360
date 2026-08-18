import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicConfig } from "@/config/env/public";
import type { Database } from "@/types/database.types";

export function createSupabaseBrowserClient() {
  const config = getSupabasePublicConfig();

  return createBrowserClient<Database>(config.url, config.publishableKey);
}
