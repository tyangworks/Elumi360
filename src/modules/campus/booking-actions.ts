"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";
export async function statement(student: string, owner: boolean) {
  if (
    !z.uuid().safeParse(student).success ||
    typeof owner !== "boolean" ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  return (
    await db.rpc("campus_statement", { p_student: student, p_owner: owner })
  ).data;
}
export async function updateBooking(student: string, data: Json) {
  if (
    !z.uuid().safeParse(student).success ||
    !z
      .object({
        action: z.enum([
          "confirm",
          "book",
          "wait",
          "leave",
          "cancel",
          "reschedule",
          "merge",
          "move",
        ]),
      })
      .safeParse(data).success ||
    !(await getVerifiedAuthClaims())
  )
    return "invalid";
  const db = await createSupabaseServerClient();
  return (
    (
      await db.rpc("manage_campus_booking", {
        p_student: student,
        p_data: data,
      })
    ).error?.code ?? "ok"
  );
}
