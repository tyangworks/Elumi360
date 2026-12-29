"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { packAction, rulesSchema } from "./rules";
export async function saveRules(provider: string, data: FormData) {
  if (!z.uuid().safeParse(provider).success || !(await getVerifiedAuthClaims()))
    return false;
  const num = (key: string) => (data.get(key) ? Number(data.get(key)) : null);
  const r = rulesSchema.safeParse({
    allow_leave: data.has("allow_leave"),
    leave_hours: num("leave_hours") ?? 0,
    allow_makeup: data.has("allow_makeup"),
    makeup_days: num("makeup_days"),
    charge_absent: data.has("charge_absent"),
    allow_cancel: data.has("allow_cancel"),
    cancel_hours: num("cancel_hours"),
    validity_days: num("validity_days"),
  });
  if (!r.success) return false;
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("save_booking_rules", {
    p_org: provider,
    p_rules: r.data,
    p_token: String(data.get("revision") ?? ""),
  });
  return !error;
}
export async function updatePack(input: unknown) {
  const r = packAction.safeParse(input);
  if (!r.success || !(await getVerifiedAuthClaims())) return false;
  const db = await createSupabaseServerClient();
  const { id, token, action, units, days } = r.data;
  const { error } = await db.rpc("manage_course_pack", {
    p_pack: id,
    p_token: token,
    p_action: action,
    p_units: units,
    p_days: days,
  });
  return !error;
}
