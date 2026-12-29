"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function save(
  org: string,
  family: string | null,
  revision: string,
  form: FormData,
) {
  if (
    !z.uuid().safeParse(org).success ||
    (family !== null && !z.uuid().safeParse(family).success) ||
    !(await getVerifiedAuthClaims())
  )
    return false;
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const db = await createSupabaseServerClient();
  if (family && form.has("tags")) {
    const { error } = await db.rpc("route_family", {
      p_org: org,
      p_family: family,
      p_assignee: read("assignee"),
      p_tags: read("tags"),
      p_version: revision,
    });
    return !error;
  }
  const { error } = family
    ? await db.rpc("admission_followup", {
        p_org: org,
        p_family: family,
        p_revision: revision,
        p_note: read("note"),
        p_due: read("due"),
        p_closed: form.has("closed"),
        p_slot: read("slot"),
      })
    : await db.rpc("renewal_rules", {
        p_org: org,
        p_version: revision,
        p_low: read("low"),
        p_days: read("days"),
      });
  return !error;
}
