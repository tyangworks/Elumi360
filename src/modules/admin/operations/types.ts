import type { Database } from "@/types/database.types";

export type Provider = Database["public"]["Tables"]["providers"]["Row"];
export type ProviderClaimRequest =
  Database["public"]["Tables"]["provider_claim_requests"]["Row"];

type AdminImportRpcRow =
  Database["public"]["Functions"]["get_admin_import_records"]["Returns"][number];

export type AdminClaimEvidence = Readonly<{
  id: string;
  claim_id: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
  signed_url?: string;
}>;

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
  > & {
    relationship_declaration?: string;
    applicant_note?: string | null;
    internal_note?: string | null;
    decision_reason?: string | null;
    reviewed_by?: string | null;
    reviewed_at?: string | null;
    updated_at?: string;
    evidence: readonly AdminClaimEvidence[];
    provider: Pick<Provider, "id" | "slug" | "name" | "status"> | null;
  }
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
): "approve" | "reject" | "under_review" | "needs_information" | null {
  if (typeof value !== "string") return null;
  const decision = value.trim().toLowerCase();
  return ["approve", "reject", "under_review", "needs_information"].includes(
    decision,
  )
    ? (decision as "approve" | "reject" | "under_review" | "needs_information")
    : null;
}
