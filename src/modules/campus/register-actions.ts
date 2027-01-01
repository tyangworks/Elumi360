"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function registerPage(
  slot: string | null,
  page: number,
  view = "all",
  query = "",
) {
  if (
    typeof query !== "string" ||
    query.length > 100 ||
    !["all", "pending", "today", "review", "feedback"].includes(view) ||
    !z.uuid().nullable().safeParse(slot).success ||
    !Number.isSafeInteger(page) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  return (
    await db.rpc("work_register", {
      p_view: view,
      p_query: query.trim(),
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

export async function reviewMark(slot: string, item: Record<string, string>) {
  if (!z.uuid().safeParse(slot).success || !(await getVerifiedAuthClaims()))
    return false;
  return !(
    await (
      await createSupabaseServerClient()
    ).rpc("review_mark", { p_slot: slot, p_item: item })
  ).error;
}
export async function conversation(
  id: string,
  page: number,
  post?: { key: string; text: string },
) {
  if (
    !z.uuid().safeParse(id).success ||
    !Number.isSafeInteger(page) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  return (
    await (
      await createSupabaseServerClient()
    ).rpc("lesson_conversation", { p_id: id, p_page: page, p_post: post ?? {} })
  ).data;
}
export async function growth() {
  if (!(await getVerifiedAuthClaims())) return null;
  return (await (await createSupabaseServerClient()).rpc("family_growth")).data;
}
