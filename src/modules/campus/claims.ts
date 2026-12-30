"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function manageRegistration(
  student: string,
  version: string,
  action: string,
  form: FormData,
) {
  if (
    !z.uuid().safeParse(student).success ||
    !z.uuid().safeParse(version).success ||
    !(await getVerifiedAuthClaims())
  )
    return { error: "invalid" };
  const db = await createSupabaseServerClient();
  if (["invite", "revoke", "unlink"].includes(action)) {
    const email = String(form.get("email") ?? "").trim();
    if (action === "invite" && !z.email().safeParse(email).success)
      return { error: "email" };
    const { data, error } = await db.rpc("family_invitation", {
      p_student: student,
      p_version: version,
      p_email: email,
      p_action: action,
    });
    return error
      ? { error: error.code }
      : { secret: action === "invite" ? data : null };
  }
  const [loc, group] = String(form.get("destination")).split("/");
  const units = action === "join" ? String(form.get("units")) : "0";
  if (
    !["join", "transfer", "retain"].includes(action) ||
    !z.uuid().safeParse(loc).success ||
    !z.uuid().safeParse(group).success ||
    !/^\d{1,6}$/.test(units) ||
    Number(units) > 100000
  )
    return { error: "invalid" };
  const { error } = await db.rpc("enroll_imported", {
    p_student: student,
    p_revision: version,
    p_destination: loc,
    p_class: group,
    p_action: action,
    p_units: Number(units),
  });
  return error ? { error: error.code } : { secret: null };
}
export async function linkChild(code: string, child?: string) {
  if (
    !z
      .string()
      .regex(/^[0-9a-f]{32}$/i)
      .safeParse(code).success ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  if (child === undefined) {
    const { data } = await db.rpc("claim_preview", { p_code: code });
    const preview = z
      .object({ provider: z.string(), name: z.string(), code: z.string() })
      .safeParse(data);
    return preview.success ? preview.data : null;
  }
  if (!z.uuid().safeParse(child).success) return null;
  const { error } = await db.rpc("claim_student", {
    p_code: code,
    p_child: child,
  });
  return error ? null : true;
}
