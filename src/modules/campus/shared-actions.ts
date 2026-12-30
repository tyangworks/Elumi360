"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
const id = z.uuid();
export async function guardian(idValue: string, action: string, email = "") {
  if (
    !id.safeParse(idValue).success ||
    !["accept", "remove", "invite"].includes(action) ||
    (action === "invite" && !z.email().safeParse(email).success) ||
    !(await getVerifiedAuthClaims())
  )
    return false;
  const db = await createSupabaseServerClient();
  return !(
    await db.rpc("manage_guardian", {
      p_id: idValue,
      p_action: action,
      p_email: email,
    })
  ).error;
}
export async function history(student: string) {
  if (!id.safeParse(student).success || !(await getVerifiedAuthClaims()))
    return null;
  const db = await createSupabaseServerClient();
  return (await db.rpc("registration_history", { p_student: student })).data;
}
export async function correct(
  student: string,
  slot: string,
  revision: string,
  mark: string,
  note: string,
) {
  if (
    ![student, slot, revision].every((x) => id.safeParse(x).success) ||
    !z.string().trim().min(1).max(300).safeParse(note).success ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  return (
    await db.rpc("correct_imported", {
      p_student: student,
      p_slot: slot,
      p_revision: revision,
      p_note: note.trim(),
      p_mark: mark,
    })
  ).data;
}
