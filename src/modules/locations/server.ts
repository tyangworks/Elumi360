import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type { LocationPayload, LocationRow, LocationStatus } from "./types";
import { locationPayloadJson } from "./types";

export async function recordLocationAuditEvent(
  locationId: string | null,
  outcome: "invalid" | "failed" | "rejected",
  reason: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) return;
    const client = await createSupabaseServerClient();
    await client.rpc("record_location_audit_event", {
      ...(locationId ? { p_target_id: locationId } : {}),
      p_outcome: outcome,
      p_reason: reason,
      p_correlation_id: crypto.randomUUID(),
    });
  } catch {
    // A failed audit must never turn a failed mutation into a success.
  }
}

export async function getProviderLocations(providerId: string) {
  if (!(await getVerifiedAuthClaims())) return { locations: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_list_locations", {
      p_provider_id: providerId,
    });
    return {
      locations: error ? [] : ((data ?? []) as LocationRow[]),
      error: Boolean(error),
    };
  } catch {
    return { locations: [], error: true };
  }
}

export async function getPublicLocations(providerId: string) {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("public_list_locations", {
      p_provider_id: providerId,
    });
    return {
      locations: error ? [] : ((data ?? []) as LocationRow[]),
      error: Boolean(error),
    };
  } catch {
    return { locations: [], error: true };
  }
}

export async function createProviderLocation(
  providerId: string,
  payload: LocationPayload,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_create_location", {
      p_provider_id: providerId,
      p_payload: locationPayloadJson(payload),
    });
    if (error) {
      await recordLocationAuditEvent(
        null,
        error.code === "42501" ? "rejected" : "invalid",
        error.code === "42501"
          ? "provider_membership_required"
          : "invalid_location_payload",
      );
      return {
        status:
          error.code === "42501"
            ? ("forbidden" as const)
            : ("invalid" as const),
      };
    }
    return { status: "success" as const, id: data };
  } catch {
    await recordLocationAuditEvent(null, "failed", "location_create_exception");
    return { status: "error" as const };
  }
}

export async function updateProviderLocation(
  id: string,
  payload: LocationPayload,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("provider_update_location", {
      p_location_id: id,
      p_payload: locationPayloadJson(payload),
      p_expected_updated_at: expected,
    });
    if (error) {
      await recordLocationAuditEvent(
        id,
        error.code === "42501"
          ? "rejected"
          : error.code === "40001"
            ? "failed"
            : "invalid",
        error.code === "40001"
          ? "location_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_location_payload",
      );
      return {
        status:
          error.code === "40001"
            ? ("conflict" as const)
            : error.code === "42501"
              ? ("forbidden" as const)
              : ("invalid" as const),
      };
    }
    return { status: "success" as const };
  } catch {
    await recordLocationAuditEvent(id, "failed", "location_update_exception");
    return { status: "error" as const };
  }
}

export async function setProviderLocationStatus(
  id: string,
  status: LocationStatus,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("provider_set_location_status", {
      p_location_id: id,
      p_status: status,
      p_expected_updated_at: expected,
    });
    if (error) {
      await recordLocationAuditEvent(
        id,
        error.code === "42501"
          ? "rejected"
          : error.code === "40001"
            ? "failed"
            : "invalid",
        error.code === "40001"
          ? "location_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_location_status",
      );
      return {
        status:
          error.code === "40001"
            ? ("conflict" as const)
            : error.code === "42501"
              ? ("forbidden" as const)
              : ("invalid" as const),
      };
    }
    return { status: "success" as const };
  } catch {
    await recordLocationAuditEvent(id, "failed", "location_status_exception");
    return { status: "error" as const };
  }
}

export async function getAdminLocations(providerId: string) {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("admin_list_locations", {
      p_provider_id: providerId,
    });
    return {
      locations: error ? [] : ((data ?? []) as LocationRow[]),
      error: Boolean(error),
    };
  } catch {
    return { locations: [], error: true };
  }
}

export async function setAdminLocationStatus(
  id: string,
  status: LocationStatus,
  expected: string,
) {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("admin_set_location_status", {
      p_location_id: id,
      p_status: status,
      p_expected_updated_at: expected,
    });
    if (error) {
      await recordLocationAuditEvent(
        id,
        error.code === "40001" ? "failed" : "rejected",
        error.code === "40001"
          ? "location_conflict"
          : "admin_authorization_required",
      );
      return {
        status:
          error.code === "40001" ? ("conflict" as const) : ("error" as const),
      };
    }
    return { status: "success" as const };
  } catch {
    await recordLocationAuditEvent(
      id,
      "failed",
      "admin_location_status_exception",
    );
    return { status: "error" as const };
  }
}
