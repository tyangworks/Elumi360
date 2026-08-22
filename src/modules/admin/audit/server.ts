import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type { Json } from "@/types/database.types";

export type AdminAuditEvent = Readonly<{
  id: string;
  actor_profile_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  outcome: string;
  correlation_id: string;
  summary: Record<string, unknown>;
  created_at: string;
}>;

export type AdminAuditAction =
  "create" | "update" | "status_change" | "import" | "export" | "claim_review";
export type AdminAuditTarget =
  "provider" | "import_batch" | "import_record" | "claim" | "membership";

export async function recordAdminAuditEvent(input: {
  action: AdminAuditAction;
  targetType: AdminAuditTarget;
  targetId?: string;
  outcome?: "success" | "duplicate" | "invalid" | "failed" | "rejected";
  summary?: Record<string, unknown>;
  correlationId?: string;
}): Promise<boolean> {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result = await client.rpc("record_admin_audit_event", {
      p_action: input.action,
      p_target_type: input.targetType,
      ...(input.targetId ? { p_target_id: input.targetId } : {}),
      p_correlation_id: input.correlationId ?? crypto.randomUUID(),
      p_outcome: input.outcome ?? "success",
      p_summary: (input.summary ?? {}) as Json,
    });
    return !result.error;
  } catch {
    return false;
  }
}

export async function getAdminAuditEvents(
  action?: unknown,
  targetType?: unknown,
  outcome?: unknown,
  correlationId?: unknown,
): Promise<{ events: readonly AdminAuditEvent[]; error: boolean }> {
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result = await client.rpc("get_admin_audit_events", {
      p_action: typeof action === "string" && action ? action : undefined,
      p_target_type:
        typeof targetType === "string" && targetType ? targetType : undefined,
      p_outcome: typeof outcome === "string" && outcome ? outcome : undefined,
      p_correlation_id:
        typeof correlationId === "string" && correlationId.trim()
          ? correlationId.trim().slice(0, 120)
          : undefined,
      p_limit: 100,
    });
    if (result.error || !Array.isArray(result.data))
      return { events: [], error: true };
    return { events: result.data as AdminAuditEvent[], error: false };
  } catch {
    return { events: [], error: true };
  }
}
