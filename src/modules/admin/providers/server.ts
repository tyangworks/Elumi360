import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import { AppError } from "@/lib/errors";
import { recordAdminAuditEvent } from "@/modules/admin/audit/server";
import { parseAdminOperationId } from "../operations/types";
import type { Json } from "@/types/database.types";
import {
  parseAdminProviderQuery,
  type AdminProvider,
  type ProviderStatus,
} from "./types";

export async function getAdminProviders(
  query?: unknown,
  status?: unknown,
  page?: unknown,
  sort?: unknown,
): Promise<{
  providers: readonly AdminProvider[];
  page: number;
  hasNextPage: boolean;
  error: boolean;
}> {
  const parsed = parseAdminProviderQuery(query, status, page, sort);
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result = await client.rpc("admin_list_provider_page", {
      p_query: parsed.query,
      p_status: parsed.status || undefined,
      p_page: parsed.page,
      p_page_size: 25,
      p_sort: parsed.sort,
    });
    const pageData = result.data as {
      providers?: unknown;
      has_next_page?: unknown;
    } | null;
    const rows = Array.isArray(pageData?.providers) ? pageData.providers : [];
    return result.error
      ? { providers: [], page: parsed.page, hasNextPage: false, error: true }
      : {
          providers: rows as AdminProvider[],
          page: parsed.page,
          hasNextPage: pageData?.has_next_page === true,
          error: false,
        };
  } catch {
    return {
      providers: [],
      page: parsed.page,
      hasNextPage: false,
      error: true,
    };
  }
}

export async function getAdminProviderById(
  id: unknown,
): Promise<AdminProvider | null> {
  const parsedId = parseAdminOperationId(id);
  if (!parsedId) return null;
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result = await client.rpc("admin_get_provider", {
      p_provider_id: parsedId,
    });
    return result.error ? null : result.data;
  } catch {
    return null;
  }
}

export async function getAdminProviderMemberships(id: unknown) {
  const parsedId = parseAdminOperationId(id);
  if (!parsedId) return { memberships: [], error: true };
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc(
      "admin_list_provider_memberships",
      { p_provider_id: parsedId },
    );
    return { memberships: error ? [] : (data ?? []), error: Boolean(error) };
  } catch {
    return { memberships: [], error: true };
  }
}

export async function createAdminProvider(payload: unknown) {
  return mutateAdminProvider("create", payload);
}
export async function updateAdminProvider(
  id: unknown,
  payload: unknown,
  expectedUpdatedAt: unknown,
) {
  const parsedId = parseAdminOperationId(id);
  if (!parsedId) {
    const audited = await recordAdminAuditEvent({
      action: "update",
      targetType: "provider",
      outcome: "invalid",
      summary: { reason: "invalid_provider_id" },
    });
    return audited === false
      ? { status: "error" as const }
      : { status: "invalid" as const };
  }
  return mutateAdminProvider(
    "update",
    payload,
    parsedId,
    typeof expectedUpdatedAt === "string" ? expectedUpdatedAt : null,
  );
}
export async function setAdminProviderStatus(
  id: unknown,
  status: unknown,
  expectedUpdatedAt: unknown,
) {
  const parsedId = parseAdminOperationId(id);
  if (!parsedId || (status !== "active" && status !== "inactive")) {
    const audited = await recordAdminAuditEvent({
      action: "status_change",
      targetType: "provider",
      ...(parsedId ? { targetId: parsedId } : {}),
      outcome: "invalid",
      summary: { reason: "invalid_request" },
    });
    return audited === false
      ? { status: "error" as const }
      : { status: "invalid" as const };
  }
  const correlationId = crypto.randomUUID();
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const { error } = await client.rpc("admin_set_provider_status", {
      p_provider_id: parsedId,
      p_status: status as ProviderStatus,
      p_expected_updated_at:
        typeof expectedUpdatedAt === "string" ? expectedUpdatedAt : "",
    });
    if (error) {
      const audited = await recordAdminAuditEvent({
        action: "status_change",
        targetType: "provider",
        targetId: parsedId,
        outcome: error.code === "40001" ? "failed" : "failed",
        correlationId,
        summary: { status_after: status === "active" ? "active" : "inactive" },
      });
      return {
        status:
          audited === false
            ? ("error" as const)
            : error.code === "40001"
              ? ("conflict" as const)
              : ("error" as const),
      };
    }
    return { status: "success" as const };
  } catch (error) {
    const audited = await recordAdminAuditEvent({
      action: "status_change",
      targetType: "provider",
      targetId: parsedId,
      outcome: "failed",
      correlationId,
      summary: { reason: "status_change_exception" },
    });
    if (audited === false) return { status: "error" as const };
    return error instanceof AppError && error.code === "forbidden"
      ? { status: "forbidden" as const }
      : { status: "error" as const };
  }
}

async function mutateAdminProvider(
  mode: "create" | "update",
  payload: unknown,
  id?: string,
  expectedUpdatedAt?: string | null,
) {
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    const audited = await recordAdminAuditEvent({
      action: mode === "create" ? "create" : "update",
      targetType: "provider",
      ...(id ? { targetId: id } : {}),
      outcome: "invalid",
      summary: { reason: "invalid_payload" },
    });
    return audited === false
      ? { status: "error" as const }
      : { status: "invalid" as const };
  }
  const correlationId = crypto.randomUUID();
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const result =
      mode === "create"
        ? await client.rpc("admin_create_provider", {
            p_payload: payload as Json,
          })
        : await client.rpc("admin_update_provider", {
            p_provider_id: id!,
            p_payload: payload as Json,
            p_expected_updated_at: expectedUpdatedAt ?? "",
          });
    if (result.error) {
      const audited = await recordAdminAuditEvent({
        action: mode === "create" ? "create" : "update",
        targetType: "provider",
        ...(id ? { targetId: id } : {}),
        outcome: result.error.code === "40001" ? "failed" : "failed",
        correlationId,
        summary: {
          reason: result.error.code === "40001" ? "conflict" : "failed",
        },
      });
      return {
        status:
          audited === false
            ? ("error" as const)
            : result.error.code === "40001"
              ? ("conflict" as const)
              : ("error" as const),
      };
    }
    if (typeof result.data !== "string") {
      const audited = await recordAdminAuditEvent({
        action: mode === "create" ? "create" : "update",
        targetType: "provider",
        ...(id ? { targetId: id } : {}),
        outcome: "failed",
        correlationId,
        summary: { reason: "invalid_database_result" },
      });
      return audited === false
        ? { status: "error" as const }
        : { status: "error" as const };
    }
    return { status: "success" as const };
  } catch (error) {
    const audited = await recordAdminAuditEvent({
      action: mode === "create" ? "create" : "update",
      targetType: "provider",
      ...(id ? { targetId: id } : {}),
      outcome: "failed",
      summary: { reason: "provider_mutation_exception" },
    });
    if (audited === false) return { status: "error" as const };
    return error instanceof AppError && error.code === "forbidden"
      ? { status: "forbidden" as const }
      : { status: "error" as const };
  }
}
