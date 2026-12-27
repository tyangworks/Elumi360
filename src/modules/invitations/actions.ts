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
    role: formData.get("role") ?? "staff",
  });
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const token = randomBytes(24).toString("hex");
  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as InvitationMutationClient)
    .from("provider_invitations")
    .insert({
      provider_id: parsed.data.provider_id,
      email: parsed.data.email.toLowerCase(),
      role: parsed.data.role,
      token,
      status: "pending",
      invited_by_profile_id: claims.sub,
    });

  if (error) return { ok: false, error: "invite_failed" };
  revalidatePath(`/provider/${parsed.data.provider_id}/team`);
  return { ok: true, token };
}

export async function revokeInvitationAction(
  invitationId: string,
  providerId: string,
): Promise<{ ok: boolean }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims || !invitationId) return { ok: false };

  const client = await createSupabaseServerClient();
  const { error } = await (client as unknown as InvitationMutationClient)
    .from("provider_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId);

  revalidatePath(`/provider/${providerId}/team`);
  return { ok: !error };
}

export async function acceptInvitationAction(
  token: string,
): Promise<{ ok: boolean; providerId?: string; error?: string }> {
  const claims = await requireVerifiedAuthClaims();
  if (!claims) return { ok: false, error: "unauthorized" };
  if (!token || token.trim().length < 16)
    return { ok: false, error: "invalid_token" };

  const client = await createSupabaseServerClient();
  const { data, error } = await (client as unknown as InvitationRpcClient).rpc(
    "accept_provider_invitation",
    { p_token: token.trim() },
  );

  if (error || !data) return { ok: false, error: "accept_failed" };
  revalidatePath("/provider");
  return { ok: true, providerId: data };
}

type InvitationMutationClient = {
  from: (table: string) => {
    insert: (values: Record<string, unknown>) => Promise<{ error: unknown }>;
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: string) => Promise<{ error: unknown }>;
    };
  };
};

type InvitationRpcClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: string | null; error: unknown }>;
};
