import type { Database } from "@/types/database.types";

export type ProviderClaimRequest = Pick<
  Database["public"]["Tables"]["provider_claim_requests"]["Row"],
  | "id"
  | "provider_id"
  | "claimant_profile_id"
  | "status"
  | "relationship_declaration"
  | "applicant_note"
  | "decision_reason"
  | "reviewed_at"
  | "created_at"
  | "updated_at"
>;
export type ProviderClaimRequestStatus =
  Database["public"]["Enums"]["provider_claim_request_status"];

export type ProviderClaimActionState = Readonly<{
  status:
    | "idle"
    | "success"
    | "duplicate"
    | "unauthenticated"
    | "invalid"
    | "unavailable"
    | "error";
  message?: string;
}>;

export function parseClaimApplicantNote(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return null;
  const note = value.trim();
  return note.length <= 2000 ? note || null : null;
}

export type CurrentProviderClaimsResult = Readonly<{
  claims: readonly ProviderClaimRequest[];
  error: boolean;
}>;

export const CLAIM_EVIDENCE_MAX_BYTES = 5 * 1024 * 1024;
export const CLAIM_EVIDENCE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export function parseClaimDeclaration(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const declaration = value.trim();
  return declaration.length >= 10 && declaration.length <= 2000
    ? declaration
    : null;
}

export function normalizeEvidenceFilename(value: unknown): string {
  const raw = typeof value === "string" ? value : "evidence";
  const normalized = raw
    .normalize("NFKC")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80);
  return normalized || "evidence";
}

export const idleProviderClaimState: ProviderClaimActionState = {
  status: "idle",
};

export function parseProviderClaimProviderId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(
    id,
  )
    ? id
    : null;
}

export const parseProviderClaimId = parseProviderClaimProviderId;
