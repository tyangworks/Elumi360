"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function registerPage(slot: string | null, page: number) {
  if (
    !z.uuid().nullable().safeParse(slot).success ||
    !Number.isSafeInteger(page) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  return (
    await db.rpc("register_data", {
      p_slot: slot ?? "00000000-0000-0000-0000-000000000000",
      p_page: page,
    })
  ).data;
}
const row = z.object({
  id: z.uuid(),
  src: z.enum(["import", "web"]),
  rev: z.string().max(160),
  mark: z.enum(["early", "present", "late", "absent", "feedback"]),
  note: z.string().trim().min(1).max(1500).optional(),
});
export async function registerWrite(
  slot: string,
  token: string,
  items: unknown,
) {
  const rows = z.array(row).min(1).max(20).safeParse(items);
  if (
    !rows.success ||
    !z.uuid().safeParse(slot).success ||
    typeof token !== "string" ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  return (
    await (
      await createSupabaseServerClient()
    ).rpc("register_write", { p_slot: slot, p_token: token, p_rows: rows.data })
  ).data;
}
export async function progressPage(page: number) {
  if (!Number.isSafeInteger(page) || !(await getVerifiedAuthClaims()))
    return null;
  return (
    await (
      await createSupabaseServerClient()
    ).rpc("family_progress", { p_page: page })
  ).data;
}
export async function confirmLesson(id: string) {
  if (!z.uuid().safeParse(id).success || !(await getVerifiedAuthClaims()))
    return false;
  return !(
    await (
      await createSupabaseServerClient()
    ).rpc("confirm_lesson", { p_id: id })
  ).error;
}
