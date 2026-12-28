"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import {
  profileSafeError,
  profileValidationErrors,
  type ProfileActionState,
} from "./errors";
import { getProfilesTable } from "./types";
import { parseProfileUpdatePayload } from "./validation";

export async function updateCurrentProfile(
  payload: unknown,
): Promise<ProfileActionState> {
  const parsed = parseProfileUpdatePayload(payload);
  if (!parsed.success) return profileValidationErrors(parsed.error);

  const claims = await getVerifiedAuthClaims();
  if (!claims) return profileSafeError();

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await getProfilesTable(client)
      .update({
        ...parsed.data.address,
        display_name: parsed.data.displayName,
        contact_phone: parsed.data.contactPhone,
        preferred_language: parsed.data.preferredLanguage,
        timezone: parsed.data.timezone,
      })
      .eq("id", claims.sub)
      .select(
        "id,display_name,contact_phone,preferred_language,timezone,created_at,updated_at",
      )
      .maybeSingle();

    if (error || data?.id !== claims.sub) return profileSafeError();

    revalidatePath("/account");
    revalidatePath("/account/profile");
    return { status: "success", message: "Profile saved." };
  } catch {
    return profileSafeError();
  }
}
