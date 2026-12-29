"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mark } from "./model";
export async function record(
  org: string,
  slot: string,
  token: string,
  status: string,
) {
  const parsed = z
    .object({
      p_org: z.uuid(),
      p_slot: z.uuid(),
      p_token: z.string().max(200),
      p_mark: mark,
    })
    .safeParse({ p_org: org, p_slot: slot, p_token: token, p_mark: status });
  if (!parsed.success || !(await getVerifiedAuthClaims())) return false;
  const db = await createSupabaseServerClient();
  return !(await db.rpc("mark_instructor", parsed.data)).error;
}
