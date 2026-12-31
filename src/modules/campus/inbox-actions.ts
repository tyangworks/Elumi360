"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function reviewQueue(org: string, tab: string, page: number) {
  if (
    !z.uuid().safeParse(org).success ||
    ![
      "issues",
      "pending",
      "history",
      "checks",
      "receipts",
      "exchange",
    ].includes(tab) ||
    !Number.isSafeInteger(page) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  if (tab === "exchange")
    return (await db.rpc("exchange_queue", { p_org: org, p_page: page })).data;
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

export async function batchReview(
  kind: string,
  items: { student: string; id: string }[],
) {
  const rows = z
    .array(z.object({ student: z.uuid(), id: z.uuid() }))
    .min(1)
    .max(20)
    .safeParse(items);
  if (
    !rows.success ||
    ![
      "approve",
      "decline",
      "accepted",
      "rejected",
      "nudge",
      "receipt",
    ].includes(kind) ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  return (await db.rpc("review_batch", { kind, items: rows.data })).data;
}
export async function exchange(
  kind: string,
  ref: string,
  payload: Record<string, string> = {},
) {
  if (
    !z.uuid().safeParse(ref).success ||
    !["apply", "book", "withdraw", "present"].includes(kind) ||
    !(await getVerifiedAuthClaims())
  )
    return false;
  const db = await createSupabaseServerClient();
  return !(await db.rpc("exchange_action", { kind, ref, payload })).error;
}

export async function visitingRoll(page: number) {
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  return (
    await (
      await createSupabaseServerClient()
    ).rpc("visiting_roll", { p_page: page })
  ).data;
}
export async function markVisitor(id: string, slot: string) {
  if (
    !z.uuid().safeParse(id).success ||
    !z.uuid().safeParse(slot).success ||
    !(await getVerifiedAuthClaims())
  )
    return false;
  return !(
    await (
      await createSupabaseServerClient()
    ).rpc("mark_visitor", { p_request: id, p_slot: slot })
  ).error;
}
