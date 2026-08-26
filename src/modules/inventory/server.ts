import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type {
  InventoryPayload,
  InventoryRow,
  PublicOccurrenceInventory,
} from "./types";
import { inventoryPayloadJson } from "./types";

const NO_INVENTORY_TARGET = "00000000-0000-0000-0000-000000000000";

export async function getProviderInventory(occurrenceId: string) {
  if (!(await getVerifiedAuthClaims())) return { inventory: [], error: false };
  try {
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_list_inventory", { p_occurrence_id: occurrenceId });
    return {
      inventory: error ? [] : ((data ?? []) as InventoryRow[]),
      error: Boolean(error),
    };
  } catch {
    return { inventory: [], error: true };
  }
}

export async function getProviderInventoryForProvider(providerId: string) {
  if (!(await getVerifiedAuthClaims())) return { inventory: [], error: false };
  try {
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_list_inventory_for_provider", {
      p_provider_id: providerId,
      p_from: new Date(Date.now() - 365 * 86400000).toISOString(),
      p_to: new Date(Date.now() + 730 * 86400000).toISOString(),
    });
    return {
      inventory: error ? [] : ((data ?? []) as InventoryRow[]),
      error: Boolean(error),
    };
  } catch {
    return { inventory: [], error: true };
  }
}

export async function getAdminInventory(providerId: string) {
  try {
    await requireCurrentPlatformRole("admin");
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("admin_list_inventory", { p_provider_id: providerId });
    return {
      inventory: error ? [] : ((data ?? []) as InventoryRow[]),
      error: Boolean(error),
    };
  } catch {
    return { inventory: [], error: true };
  }
}

export async function getPublicOccurrenceInventory(providerId: string) {
  try {
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("public_list_occurrence_inventory", { p_provider_id: providerId });
    return {
      inventory: error ? [] : ((data ?? []) as PublicOccurrenceInventory[]),
      error: Boolean(error),
    };
  } catch {
    return { inventory: [], error: true };
  }
}

export async function recordInventoryAuditEvent(
  providerId: string,
  id: string | null,
  outcome: "invalid" | "failed" | "rejected",
  reason: string,
) {
  try {
    if (!(await getVerifiedAuthClaims())) return;
    await (
      await createSupabaseServerClient()
    ).rpc("record_inventory_audit_event", {
      p_provider_id: providerId,
      p_target_id: id ?? NO_INVENTORY_TARGET,
      p_outcome: outcome,
      p_reason: reason,
      p_correlation_id: crypto.randomUUID(),
    });
  } catch {
    // Preserve the original mutation outcome.
  }
}

export async function createProviderInventory(
  occurrenceId: string,
  providerId: string,
  payload: InventoryPayload,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const { data, error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_create_inventory", {
      p_occurrence_id: occurrenceId,
      p_payload: inventoryPayloadJson(payload),
    });
    if (error) {
      await recordInventoryAuditEvent(
        providerId,
        null,
        error.code === "42501" ? "rejected" : "invalid",
        error.code === "42501"
          ? "provider_membership_required"
          : "invalid_inventory_payload",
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
    await recordInventoryAuditEvent(
      providerId,
      null,
      "failed",
      "inventory_create_exception",
    );
    return { status: "error" as const };
  }
}

export async function updateProviderInventory(
  id: string,
  providerId: string,
  payload: InventoryPayload,
  expected: string,
) {
  try {
    if (!(await getVerifiedAuthClaims()))
      return { status: "unauthenticated" as const };
    const { error } = await (
      await createSupabaseServerClient()
    ).rpc("provider_update_inventory", {
      p_inventory_id: id,
      p_payload: inventoryPayloadJson(payload),
      p_expected_updated_at: expected,
    });
    if (error) {
      await recordInventoryAuditEvent(
        providerId,
        id,
        error.code === "40001"
          ? "failed"
          : error.code === "42501"
            ? "rejected"
            : "invalid",
        error.code === "40001"
          ? "inventory_conflict"
          : error.code === "42501"
            ? "provider_membership_required"
            : "invalid_inventory_payload",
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
    await recordInventoryAuditEvent(
      providerId,
      id,
      "failed",
      "inventory_update_exception",
    );
    return { status: "error" as const };
  }
}
