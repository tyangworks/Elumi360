"use server";
import { z } from "zod";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { filter, roster, student, type Filter } from "./model";
import type { Json } from "@/types/database.types";
export async function readPage(input: Filter, page: number, exporting = false) {
  const f = filter.safeParse(input);
  if (
    !f.success ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !(await getVerifiedAuthClaims())
  )
    return null;
  const db = await createSupabaseServerClient();
  const { error, data } = await db.rpc("campus_page", {
    ...f.data,
    p_page: page,
    p_size: exporting ? 500 : 25,
  });
  const value = roster.safeParse(data);
  return !error && value.success ? value.data : null;
}
export async function change(
  location: string,
  group: string,
  action: string,
  payload: Json,
) {
  if (
    !z.uuid().safeParse(location).success ||
    !z.uuid().safeParse(group).success ||
    !(await getVerifiedAuthClaims())
  )
    return "denied";
  if (
    action === "import" &&
    !student.array().min(1).max(3000).safeParse(payload).success
  )
    return "invalid";
  const db = await createSupabaseServerClient();
  const { error } =
    action === "offer"
      ? await db.rpc("offer_campus", {
          p_location: location,
          p_class: group,
          p_data: payload,
        })
      : await db.rpc("campus_change", {
          p_location: location,
          p_class: group,
          p_action: action,
          p_data: payload,
        });
  if (!error) return "ok";
  return (
    (
      {
        "23505": "duplicate",
        "42501": "denied",
        "40001": "stale",
        P0020: "low",
        "23P01": "overlap",
      } as Record<string, string>
    )[error.code] ?? "invalid"
  );
}

export async function allocate(
  location: string,
  group: string,
  destination: string,
  target: string,
  students: string[],
) {
  const id = z.uuid();
  const parsed = z
    .object({
      p_location: id,
      p_class: id,
      p_destination: id,
      p_target: id,
      p_students: z.array(id).min(1).max(500),
    })
    .safeParse({
      p_location: location,
      p_class: group,
      p_destination: destination,
      p_target: target,
      p_students: students,
    });
  if (!parsed.success || !(await getVerifiedAuthClaims())) return false;
  const db = await createSupabaseServerClient();
  const { error } = await db.rpc("campus_move", parsed.data);
  return !error;
}
