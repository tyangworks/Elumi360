"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { createInquirySchema, replyInquirySchema } from "./types";

export async function submitInquiryAction(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = createInquirySchema.safeParse({
    provider_id: formData.get("provider_id"),
    program_id: formData.get("program_id") ?? "",
    subject: formData.get("subject") ?? "",
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as InquiryMutationClient)
    .from("provider_inquiries")
    .insert({
      provider_id: parsed.data.provider_id,
      program_id: parsed.data.program_id,
      family_profile_id: claims.sub,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "open",
    });

  if (error) return { ok: false, error: "submit_failed" };
  revalidatePath("/account/inquiries");
  revalidatePath(`/provider/${parsed.data.provider_id}/inquiries`);
  return { ok: true };
}

export async function replyInquiryAction(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = replyInquirySchema.safeParse({
    inquiry_id: formData.get("inquiry_id"),
    provider_id: formData.get("provider_id"),
    reply_message: formData.get("reply_message") ?? "",
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as InquiryMutationClient)
    .from("provider_inquiries")
    .update({
      reply_message: parsed.data.reply_message,
      replied_by_profile_id: claims.sub,
      replied_at: new Date().toISOString(),
      status: "replied",
    })
    .eq("id", parsed.data.inquiry_id);

  if (error) return { ok: false, error: "reply_failed" };
  revalidatePath(`/provider/${parsed.data.provider_id}/inquiries`);
  revalidatePath("/account/inquiries");
  return { ok: true };
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<{ ok: boolean }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !notificationId) return { ok: false };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as InquiryMutationClient)
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId);

  revalidatePath("/account/notifications");
  return { ok: !error };
}

type InquiryMutationClient = {
  from: (table: string) => {
    insert: (values: Record<string, unknown>) => Promise<{ error: unknown }>;
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: string) => Promise<{ error: unknown }>;
    };
  };
};
