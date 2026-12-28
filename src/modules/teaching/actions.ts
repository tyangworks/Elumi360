"use server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { operation, lessonError } from "./model";

export async function manageLesson(payload: unknown) {
  const result = operation.safeParse(payload);
  if (!result.success) return "invalid";
  if (!(await getVerifiedAuthClaims())) return "denied";
  const x = result.data;
  const client = await createSupabaseServerClient();
  const { error } = await client.rpc("manage_lesson", {
    p_id: x.id,
    p_action: x.action,
    p_expected: x.expected,
    ...("target" in x ? { p_target: x.target } : {}),
    ...("previous" in x ? { p_start: x.previous } : {}),
    ...(x.action === "move" ? { p_start: x.start, p_end: x.end } : {}),
  });
  return error ? lessonError(error.code) : "saved";
}
