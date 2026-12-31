"use server";
import { z } from "zod";
import type { Json } from "@/types/database.types";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
async function client(...ids: string[]) {
  if (
    !ids.every((id) => z.uuid().safeParse(id).success) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  return createSupabaseServerClient();
}
export async function reviewData(student: string) {
  const db = await client(student);
  return db
    ? (await db.rpc("campus_review", { p_student: student })).data
    : null;
}
export async function control(student: string, p_data: Json) {
  const input = z
    .object({
      action: z.enum([
        "start",
        "finish",
        "withdraw",
        "combine",
        "undo",
        "request",
        "accepted",
        "rejected",
        "withdrawn",
      ]),
    })
    .safeParse(p_data);
  const db = await client(student);
  if (!db || !input.success) return "invalid";
  const procedure = ["start", "finish", "withdraw"].includes(input.data.action)
    ? "verify_identity"
    : ["combine", "undo"].includes(input.data.action)
      ? "group_identity"
      : "decide_credits";
  return (
    (await db.rpc(procedure, { p_student: student, p_data })).error?.code ??
    "ok"
  );
}
export async function closureChoices(site: string, group: string) {
  const db = await client(site, group);
  return db
    ? (await db.rpc("closure_choices", { p_site: site, p_class: group })).data
    : null;
}
export async function replaceLessons(
  site: string,
  group: string,
  p_data: Json,
) {
  const db = await client(site, group);
  if (!db) return null;
  return (
    await db.rpc("close_and_replace", { p_site: site, p_class: group, p_data })
  ).data;
}
