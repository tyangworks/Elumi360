"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireVerifiedAuthClaims } from "@/modules/auth/server";
import { createInvitationSchema } from "./types";

export async function createInvitationAction(
  formData: FormData,
): Promise<{ ok: boolean; token?: string; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };

  const parsed = createInvitationSchema.safeParse({
    provider_id: formData.get("provider_id"),
    email: formData.get("email") ?? "",
    role: formData.get("role"),
    teacher_location_id: formData.get("teacher_location_id") || null,
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const token = randomBytes(24).toString("hex");
  const client = await createSupabaseServerClient();
  const { error } = await client.from("provider_invitations").insert({
    provider_id: parsed.data.provider_id,
    email: parsed.data.email.toLowerCase(),
    role: "staff",
    teacher_location_id: parsed.data.teacher_location_id,
    token,
    invited_by_profile_id: claims.sub,
  });

  if (error) return { ok: false, error: "invite_failed" };
  revalidatePath(`/provider/${parsed.data.provider_id}/team`);
  return { ok: true, token };
}

export async function removeTeamAccess(
  providerId: string,
  id: string,
  member: boolean,
) {
  if (!(await requireVerifiedAuthClaims())) return false;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("remove_team_access", {
    p_provider: providerId,
    ...(member ? { p_member: id } : { p_invite: id }),
  });
  if (error || !data) return false;
  revalidatePath("/provider/" + providerId + "/team");
  return true;
}

export async function acceptInvitationAction(
  token: string,
): Promise<{ ok: boolean; providerId?: string; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };
  if (!token || token.trim().length < 16)
    return { ok: false, error: "invalid_token" };

  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("accept_provider_invitation", {
    p_token: token.trim(),
  });

  if (error || !data) return { ok: false, error: "accept_failed" };
  revalidatePath("/provider");
  return { ok: true, providerId: data };
}
