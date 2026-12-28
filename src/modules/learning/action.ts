"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function changeStudent(input: unknown) {
  const parsed = z
    .object({
      id: z.uuid(),
      token: z.string().max(160),
      action: z.enum([
        "feedback",
        "request",
        "withdraw",
        "approve",
        "decline",
        "transfer",
        "makeup",
      ]),
      value: z.string().max(1500),
    })
    .safeParse(input);
  if (!parsed.success || !(await getVerifiedAuthClaims())) return false;
  const { id, token, action, value } = parsed.data;
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("student_action", {
    p_id: id,
    p_token: token,
    p_action: action,
    p_value: value,
  });
  return !error;
}
