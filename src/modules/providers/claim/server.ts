import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedAuthClaims } from "@/modules/auth/server";

import { parseProviderClaimId, parseProviderClaimProviderId } from "./types";
import type {
  CurrentProviderClaimsResult,
  ProviderClaimRequest,
} from "./types";
import {
  CLAIM_EVIDENCE_MAX_BYTES,
  CLAIM_EVIDENCE_TYPES,
  normalizeEvidenceFilename,
  parseClaimDeclaration,
  parseClaimApplicantNote,
} from "./types";

type ClaimMutationResult =
  | { status: "success"; claim: ProviderClaimRequest }
  | { status: "unauthenticated" | "invalid" | "error" };

async function cleanupClaimEvidence(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  claimId: string,
  storagePath: string,
) {
  try {
    await client.rpc("cleanup_provider_claim_evidence", {
      p_claim_id: claimId,
      p_storage_path: storagePath,
    });
  } catch {
    // Still attempt object cleanup when the reservation RPC itself fails.
  }
  try {
    await client.storage.from("provider-claim-evidence").remove([storagePath]);
  } catch {
    // Cleanup is best-effort and must not mask the original mutation failure.
  }
}

async function cleanupExpiredClaimReservations(
  client: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  claimId: string,
) {
  const { data, error } = await client.rpc(
    "get_expired_claim_evidence_reservations",
    { p_claim_id: claimId },
  );
  if (error || !Array.isArray(data)) return;
  for (const reservation of data) {
    if (typeof reservation.storage_path !== "string") continue;
    try {
      await client.storage
        .from("provider-claim-evidence")
        .remove([reservation.storage_path]);
    } finally {
      await client.rpc("cleanup_provider_claim_evidence", {
        p_claim_id: claimId,
        p_storage_path: reservation.storage_path,
      });
    }
  }
}

export async function submitProviderClaim(
  providerId: unknown,
  declaration: unknown = "",
  evidence?: File | null,
): Promise<ClaimMutationResult | { status: "duplicate" | "unavailable" }> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { status: "unauthenticated" };

  const parsedProviderId = parseProviderClaimProviderId(providerId);
  if (!parsedProviderId) return { status: "invalid" };
  const parsedDeclaration = parseClaimDeclaration(declaration);
  if (!parsedDeclaration) return { status: "invalid" };
  if (
    evidence &&
    (!CLAIM_EVIDENCE_TYPES.includes(
      evidence.type as (typeof CLAIM_EVIDENCE_TYPES)[number],
    ) ||
      evidence.size > CLAIM_EVIDENCE_MAX_BYTES)
  )
    return { status: "invalid" };

  try {
    const client = await createSupabaseServerClient();
    const { data: provider, error: providerError } = await client
      .from("providers")
      .select("id")
      .eq("id", parsedProviderId)
      .eq("status", "active")
      .maybeSingle();
    if (providerError) return { status: "error" };
    if (!provider) return { status: "unavailable" };

    const { data, error } = await client
      .from("provider_claim_requests")
      .insert({
        provider_id: provider.id,
        claimant_profile_id: claims.sub,
        status: "pending",
        relationship_declaration: parsedDeclaration,
      })
      .select(
        "id,provider_id,claimant_profile_id,status,relationship_declaration,applicant_note,decision_reason,reviewed_at,created_at,updated_at",
      )
      .single();
    if (!error && data) {
      if (evidence) {
        await cleanupExpiredClaimReservations(client, data.id);
        const path = `${data.id}/${crypto.randomUUID()}-${normalizeEvidenceFilename(evidence.name)}`;
        const upload = await client.storage
          .from("provider-claim-evidence")
          .upload(path, evidence, {
            contentType: evidence.type,
            upsert: false,
          });
        if (upload.error) {
          await cleanupClaimEvidence(client, data.id, path);
          return { status: "error" };
        }
        const metadata = await client.from("provider_claim_evidence").insert({
          claim_id: data.id,
          claimant_profile_id: claims.sub,
          storage_path: path,
          original_filename: normalizeEvidenceFilename(evidence.name),
          content_type: evidence.type,
          size_bytes: evidence.size,
        });
        if (metadata.error) {
          await cleanupClaimEvidence(client, data.id, path);
          return { status: "error" };
        }
      }
      return { status: "success", claim: data };
    }
    if (error?.code === "23505") return { status: "duplicate" };
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export async function resubmitProviderClaim(
  claimId: unknown,
  declaration: unknown = "",
  applicantNote: unknown = null,
  evidence?: File | null,
): Promise<ClaimMutationResult> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { status: "unauthenticated" };
  const parsedClaimId = parseProviderClaimId(claimId);
  const parsedDeclaration = parseClaimDeclaration(declaration);
  const parsedNote = parseClaimApplicantNote(applicantNote);
  const hasInvalidNote =
    applicantNote !== undefined &&
    applicantNote !== null &&
    applicantNote !== "" &&
    parsedNote === null;
  if (!parsedClaimId || !parsedDeclaration || hasInvalidNote)
    return { status: "invalid" };
  if (
    evidence &&
    (!CLAIM_EVIDENCE_TYPES.includes(
      evidence.type as (typeof CLAIM_EVIDENCE_TYPES)[number],
    ) ||
      evidence.size > CLAIM_EVIDENCE_MAX_BYTES)
  )
    return { status: "invalid" };
  try {
    const client = await createSupabaseServerClient();
    let uploadedEvidencePath: string | null = null;
    if (evidence) {
      await cleanupExpiredClaimReservations(client, parsedClaimId);
      const path = `${parsedClaimId}/${crypto.randomUUID()}-${normalizeEvidenceFilename(evidence.name)}`;
      uploadedEvidencePath = path;
      const upload = await client.storage
        .from("provider-claim-evidence")
        .upload(path, evidence, { contentType: evidence.type, upsert: false });
      if (upload.error) {
        await cleanupClaimEvidence(client, parsedClaimId, path);
        return { status: "error" };
      }
      const metadata = await client.from("provider_claim_evidence").insert({
        claim_id: parsedClaimId,
        claimant_profile_id: claims.sub,
        storage_path: path,
        original_filename: normalizeEvidenceFilename(evidence.name),
        content_type: evidence.type,
        size_bytes: evidence.size,
      });
      if (metadata.error) {
        await cleanupClaimEvidence(client, parsedClaimId, path);
        return { status: "error" };
      }
    }
    const { data: claimIdResult, error: resubmitError } = await client.rpc(
      "resubmit_provider_claim_request",
      {
        p_claim_id: parsedClaimId,
        p_relationship_declaration: parsedDeclaration,
        p_applicant_note: parsedNote ?? undefined,
      },
    );
    if (resubmitError || typeof claimIdResult !== "string") {
      if (uploadedEvidencePath) {
        await cleanupClaimEvidence(client, parsedClaimId, uploadedEvidencePath);
      }
      return { status: "error" };
    }
    const { data, error } = await client
      .from("provider_claim_requests")
      .select(
        "id,provider_id,claimant_profile_id,status,relationship_declaration,applicant_note,decision_reason,reviewed_at,created_at,updated_at",
      )
      .eq("id", claimIdResult)
      .single();
    if (error || !data) {
      if (uploadedEvidencePath) {
        await cleanupClaimEvidence(client, parsedClaimId, uploadedEvidencePath);
      }
      return { status: "error" };
    }
    return { status: "success", claim: data };
  } catch {
    return { status: "error" };
  }
}

export async function getCurrentProviderClaims(): Promise<CurrentProviderClaimsResult> {
  const claims = await getVerifiedAuthClaims();
  if (!claims) return { claims: [], error: false };

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("provider_claim_requests")
      .select(
        "id,provider_id,claimant_profile_id,status,relationship_declaration,applicant_note,decision_reason,reviewed_at,created_at,updated_at",
      )
      .eq("claimant_profile_id", claims.sub)
      .order("created_at", { ascending: false });
    return { claims: error ? [] : (data ?? []), error: Boolean(error) };
  } catch {
    return { claims: [], error: true };
  }
}
