import type { Database } from "@/types/database.types";

export type Provider = Database["public"]["Tables"]["providers"]["Row"];
export type ProviderClaimRequest =
  Database["public"]["Tables"]["provider_claim_requests"]["Row"];

type AdminImportRpcRow =
  Database["public"]["Functions"]["get_admin_import_records"]["Returns"][number];

export type AdminImportReview = Readonly<
  Omit<AdminImportRpcRow, "validation_errors"> & {
    validation_errors?: AdminImportRpcRow["validation_errors"];
    provider: Pick<Provider, "id" | "slug" | "name" | "status"> | null;
    audit?: {
      actorProfileId: string | null;
      sourceType: string | null;
      sourceKey: string | null;
      sourceRunId: string | null;
      summary: Record<string, unknown>;
    };
  }
>;

export type AdminClaimReview = Readonly<
  Pick<
    ProviderClaimRequest,
    "id" | "provider_id" | "claimant_profile_id" | "status" | "created_at"
  > & { provider: Pick<Provider, "id" | "slug" | "name" | "status"> | null }
>;

export type AdminOperationsResult = Readonly<{
  imports: readonly AdminImportReview[];
  claims: readonly AdminClaimReview[];
  error: boolean;
}>;

export type AdminOperationActionState = Readonly<{
  status:
    "idle" | "success" | "error" | "forbidden" | "unauthenticated" | "invalid";
  message?: string;
}>;

export const idleAdminOperationState: AdminOperationActionState = {
  status: "idle",
};

export function parseAdminOperationId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    id,
  )
    ? id
    : null;
}

export function parseClaimDecision(
  value: unknown,
): "approve" | "reject" | null {
  if (typeof value !== "string") return null;
  const decision = value.trim().toLowerCase();
  return decision === "approve" || decision === "reject" ? decision : null;
}
