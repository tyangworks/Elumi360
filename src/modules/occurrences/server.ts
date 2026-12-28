import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type {
  OccurrencePayload,
  PublicOccurrence,
  OccurrenceRow,
  OccurrenceStatus,
} from "./types";
import { occurrencePayloadJson } from "./types";

export async function getProviderOccurrences(sessionId: string) {
  if (!(await getVerifiedAuthClaims()))
    return { occurrences: [], error: false };
  try {
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_list_occurrences", { p_session_id: sessionId });
    return {
      occurrences: error ? [] : ((data ?? []) as OccurrenceRow[]),
      error: Boolean(error),
    };
  } catch {
    return { occurrences: [], error: true };
  }
}

export async function getProviderOccurrencesForProvider(providerId: string) {
  if (!(await getVerifiedAuthClaims()))
    return { occurrences: [], error: false };
  try {
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_list_occurrences_for_provider", {
      p_provider_id: providerId,
      p_from: new Date(Date.now() - 365 * 86400000).toISOString(),
      p_to: new Date(Date.now() + 730 * 86400000).toISOString(),
    });
    return {
      occurrences: error ? [] : ((data ?? []) as OccurrenceRow[]),
      error: Boolean(error),
    };
  } catch {
    return { occurrences: [], error: true };
  }
}

export async function getAdminOccurrences(providerId: string) {
  try {
    await requireCurrentPlatformRole("admin");
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("admin_list_occurrences", { p_provider_id: providerId });
    return {
      occurrences: error ? [] : ((data ?? []) as OccurrenceRow[]),
      error: Boolean(error),
    };
  } catch {
    return { occurrences: [], error: true };
  }
}

export async function getPublicOccurrences(providerId: string) {
  try {
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("public_list_occurrences", { p_provider_id: providerId });
    return {
      occurrences: error ? [] : ((data ?? []) as PublicOccurrence[]),
      error: Boolean(error),
    };
  } catch {
    return { occurrences: [], error: true };
  }
}

export async function recordOccurrenceAuditEvent(
  providerId: string,
  id: string | null,
  outcome: "invalid" | "failed" | "rejected",
  reason: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) return;
    await (
      await createSupabaseServerClient()
    ).rpc("record_occurrence_audit_event", {
      p_provider_id: providerId,
      p_target_id: id ?? "00000000-0000-0000-0000-000000000000",
      p_outcome: outcome,
      p_reason: reason,
      p_correlation_id: crypto.randomUUID(),
    });
  } catch {
    // Preserve the original mutation outcome.
  }
}

export async function createProviderOccurrence(
  sessionId: string,
  providerId: string,
  payload: OccurrencePayload,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_create_occurrence", {
      p_session_id: sessionId,
      p_payload: occurrencePayloadJson(payload),
    });
    if (error) {
      if (error.code === "23P01") return { status: "overlap" as const };
      await recordOccurrenceAuditEvent(
        providerId,
        null,
        error.code === "42501" ? "rejected" : "invalid",
        error.code === "42501"
          ? "provider_membership_required"
          : "invalid_occurrence_payload",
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
    await recordOccurrenceAuditEvent(
      providerId,
      null,
      "failed",
      "occurrence_create_exception",
    );
    return { status: "error" as const };
  }
}

export async function updateProviderOccurrence(
  id: string,
  providerId: string,
  payload: OccurrencePayload,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const { error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_update_occurrence", {
      p_occurrence_id: id,
      p_payload: occurrencePayloadJson(payload),
      p_expected_updated_at: expected,
    });
    if (error) {
      if (error.code === "23P01") return { status: "overlap" as const };
      await recordOccurrenceAuditEvent(
        providerId,
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "occurrence_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_occurrence_payload",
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
    await recordOccurrenceAuditEvent(
      providerId,
      id,
      "failed",
      "occurrence_update_exception",
    );
    return { status: "error" as const };
  }
}

export async function setProviderOccurrenceStatus(
  id: string,
  providerId: string,
  status: OccurrenceStatus,
  reason: string | null,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const { error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_set_occurrence_status", {
      p_occurrence_id: id,
      p_status: status,
      p_reason: reason ?? "",
      p_expected_updated_at: expected,
    });
    if (error) {
      if (error.code === "23P01") return { status: "overlap" as const };
      await recordOccurrenceAuditEvent(
        providerId,
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "occurrence_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_occurrence_status",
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
    await recordOccurrenceAuditEvent(
      providerId,
      id,
      "failed",
      "occurrence_status_exception",
    );
    return { status: "error" as const };
  }
}
