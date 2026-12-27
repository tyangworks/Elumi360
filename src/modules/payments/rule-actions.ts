"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import { parseRule } from "./rules";

export async function saveCommissionRule(data: FormData) {
  const args = parseRule(data);
  if (!args) return "invalid";
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result = await client.rpc("admin_save_commission_rule", args);
    if (result.error) return "failed";
    if (result.data !== true) return "conflict";
    revalidatePath("/admin/commissions");
    revalidatePath("/provider/[id]/payments", "page");
    return "saved";
  } catch {
    return "failed";
  }
}
