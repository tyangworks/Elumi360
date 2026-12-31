"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function reviewQueue(org: string, tab: string, page: number) {
  if (
    !z.uuid().safeParse(org).success ||
    !["issues", "pending", "history", "checks", "receipts"].includes(tab) ||
    !Number.isSafeInteger(page) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  return (await db.rpc("org_inbox", { p_org: org, p_view: tab, p_page: page }))
    .data;
}
export async function respond(
  id: string,
  action: "ack" | "allow" | "deny",
  code = "",
) {
  if (
    !z.uuid().safeParse(id).success ||
    !["ack", "allow", "deny"].includes(action) ||
    typeof code !== "string" ||
    code.length > 64 ||
    !(await getVerifiedAuthClaims())
  )
    return false;
  const db = await createSupabaseServerClient();
  const { error } =
    action === "ack"
      ? await db.rpc("confirm_receipt", { p_note: id })
      : await db.rpc("vote_identity", {
          p_id: id,
          p_accept: action === "allow",
          p_code: code.trim(),
        });
  return !error;
}
