import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type {
  SessionPayload,
  SessionRow,
  SessionStatus,
  SessionWithLocations,
} from "./types";
import { sessionPayloadJson } from "./types";

export async function getProviderSessions(providerId: string) {
  if (!(await getVerifiedAuthClaims())) return { sessions: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_list_sessions", {
      p_provider_id: providerId,
    });
    if (error) return { sessions: [], error: true };
    const rows = (data ?? []) as SessionRow[];
    const rel = rows.length
      ? await client
          .from("session_locations")
          .select("session_id,location_id")
          .in(
            "session_id",
            rows.map((r) => r.id),
          )
      : { data: [], error: null };
    if (rel.error) return { sessions: [], error: true };
    const map = new Map<string, string[]>();
    for (const r of rel.data ?? [])
      map.set(r.session_id, [...(map.get(r.session_id) ?? []), r.location_id]);
    return {
      sessions: rows.map((r) => ({
        ...r,
        location_ids: map.get(r.id) ?? [],
      })) as SessionWithLocations[],
      error: false,
    };
  } catch {
    return { sessions: [], error: true };
  }
}
export async function getAdminSessions(providerId: string) {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("admin_list_sessions", {
      p_provider_id: providerId,
    });
    return {
      sessions: error ? [] : ((data ?? []) as SessionRow[]),
      error: Boolean(error),
    };
  } catch {
    return { sessions: [], error: true };
  }
}
export async function getPublicSessions(providerId: string) {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("public_list_sessions", {
      p_provider_id: providerId,
    });
    return {
      sessions: error ? [] : ((data ?? []) as SessionRow[]),
      error: Boolean(error),
    };
  } catch {
    return { sessions: [], error: true };
  }
}
export async function recordSessionAuditEvent(
  providerId: string,
  sessionId: string | null,
  outcome: "invalid" | "failed" | "rejected",
  reason: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) return;
    const client = await createSupabaseServerClient();
    await client.rpc("record_session_audit_event", {
      p_provider_id: providerId,
      ...(sessionId ? { p_target_id: sessionId } : {}),
      p_outcome: outcome,
      p_reason: reason,
      p_correlation_id: crypto.randomUUID(),
    });
  } catch {
    // Preserve the original mutation result if an audit write is unavailable.
  }
}
export async function createProviderSession(
  programId: string,
  providerId: string,
  payload: SessionPayload,
) {
  try {
    if (!(await getVerifiedAuthClaims())) {
      await recordSessionAuditEvent(
        providerId,
        null,
        "rejected",
        "authentication_required",
      );
      return { status: "unauthenticated" as const };
    }
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("save_course_offer", {
      p_scope: "session",
      p_id: programId,
      p_payload: sessionPayloadJson(payload),
    });
    if (error) {
      await recordSessionAuditEvent(
        providerId,
        null,
        error.code === "42501" ? "rejected" : "invalid",
        error.code === "42501"
          ? "provider_membership_required"
          : "invalid_session_payload",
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
    await recordSessionAuditEvent(
      providerId,
      null,
      "failed",
      "session_create_exception",
    );
    return { status: "error" as const };
  }
}
export async function updateProviderSession(
  id: string,
  providerId: string,
  payload: SessionPayload,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) {
      await recordSessionAuditEvent(
        providerId,
        id,
        "rejected",
        "authentication_required",
      );
      return { status: "unauthenticated" as const };
    }
    const { error } = await (
      await createSupabaseServerClient()
    ).rpc("save_course_offer", {
      p_scope: "session",
      p_id: id,
      p_payload: sessionPayloadJson(payload),
      p_expected: expected,
    });
    if (error) {
      await recordSessionAuditEvent(
        providerId,
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "session_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_session_payload",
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
    await recordSessionAuditEvent(
      providerId,
      id,
      "failed",
      "session_update_exception",
    );
    return { status: "error" as const };
  }
}
export async function setProviderSessionStatus(
  id: string,
  providerId: string,
  status: SessionStatus,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) {
      await recordSessionAuditEvent(
        providerId,
        id,
        "rejected",
        "authentication_required",
      );
      return { status: "unauthenticated" as const };
    }
    const { error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_set_session_status", {
      p_session_id: id,
      p_status: status,
      p_expected_updated_at: expected,
    });
    if (error) {
      await recordSessionAuditEvent(
        providerId,
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "session_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_session_status",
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
    await recordSessionAuditEvent(
      providerId,
      id,
      "failed",
      "session_status_exception",
    );
    return { status: "error" as const };
  }
}
