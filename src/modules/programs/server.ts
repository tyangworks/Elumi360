import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type {
  ProgramPayload,
  ProgramRow,
  ProgramStatus,
  ProgramWithLocations,
} from "./types";
import { programPayloadJson } from "./types";

export async function getProviderPrograms(providerId: string) {
  if (!(await getVerifiedAuthClaims())) return { programs: [], error: false };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("provider_list_programs", {
      p_provider_id: providerId,
    });
    if (error) return { programs: [], error: true };
    const rows = (data ?? []) as ProgramRow[];
    const relations = rows.length
      ? await client
          .from("program_locations")
          .select("program_id,location_id")
          .in(
            "program_id",
            rows.map((row) => row.id),
          )
      : { data: [], error: null };
    if (relations.error) return { programs: [], error: true };
    const locationMap = new Map<string, string[]>();
    for (const relation of relations.data ?? [])
      locationMap.set(relation.program_id, [
        ...(locationMap.get(relation.program_id) ?? []),
        relation.location_id,
      ]);
    return {
      programs: rows.map((row) => ({
        ...row,
        location_ids: locationMap.get(row.id) ?? [],
      })) as ProgramWithLocations[],
      error: false,
    };
  } catch {
    return { programs: [], error: true };
  }
}

export async function getPublicPrograms(providerId: string) {
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("public_list_programs", {
      p_provider_id: providerId,
    });
    return {
      programs: error ? [] : ((data ?? []) as ProgramRow[]),
      error: Boolean(error),
    };
  } catch {
    return { programs: [], error: true };
  }
}

export async function getAdminPrograms(providerId: string) {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("admin_list_programs", {
      p_provider_id: providerId,
    });
    return {
      programs: error ? [] : ((data ?? []) as ProgramRow[]),
      error: Boolean(error),
    };
  } catch {
    return { programs: [], error: true };
  }
}

export async function createProviderProgram(
  providerId: string,
  payload: ProgramPayload,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc("save_course_offer", {
      p_scope: "program",
      p_id: providerId,
      p_payload: programPayloadJson(payload),
    });
    if (error) {
      await recordProgramAuditEvent(
        null,
        error.code === "42501" ? "rejected" : "invalid",
        error.code === "42501"
          ? "provider_membership_required"
          : "invalid_program_payload",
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
    await recordProgramAuditEvent(null, "failed", "program_create_exception");
    return { status: "error" as const };
  }
}

export async function recordProgramAuditEvent(
  programId: string | null,
  outcome: "invalid" | "failed" | "rejected",
  reason: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) return;
    const client = await createSupabaseServerClient();
    await client.rpc("record_program_audit_event", {
      p_target_id: programId ?? undefined,
      p_outcome: outcome,
      p_reason: reason,
      p_correlation_id: crypto.randomUUID(),
    });
  } catch {
    /* preserve the original mutation result */
  }
}

export async function updateProviderProgram(
  id: string,
  payload: ProgramPayload,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("save_course_offer", {
      p_scope: "program",
      p_id: id,
      p_payload: programPayloadJson(payload),
      p_expected: expected,
    });
    if (error) {
      await recordProgramAuditEvent(
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "program_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_program_payload",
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
    await recordProgramAuditEvent(id, "failed", "program_update_exception");
    return { status: "error" as const };
  }
}

export async function setProviderProgramStatus(
  id: string,
  status: ProgramStatus,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("provider_set_program_status", {
      p_program_id: id,
      p_status: status,
      p_expected_updated_at: expected,
    });
    if (error) {
      await recordProgramAuditEvent(
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "program_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_program_status",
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
    await recordProgramAuditEvent(id, "failed", "program_status_exception");
    return { status: "error" as const };
  }
}

export function isProgramStatus(value: unknown): value is ProgramStatus {
  return value === "draft" || value === "active" || value === "published";
}

export async function setProgramFreeEnrollment(
  id: string,
  providerId: string,
  expected: string,
  free: boolean,
) {
  if (typeof free !== "boolean" || !id || !providerId || !expected)
    return { status: "invalid" as const };
  if (!(await getVerifiedAuthClaims()))
    return { status: "unauthenticated" as const };
  const client = await createSupabaseServerClient();
  const { error } = await client.rpc("provider_set_free_enrollment", {
    p_program_id: id,
    p_provider_id: providerId,
    p_expected_updated_at: expected,
    p_free: free,
  });
  if (error)
    return {
      status:
        error.code === "40001" ? ("conflict" as const) : ("error" as const),
    };
  return { status: "success" as const };
}
