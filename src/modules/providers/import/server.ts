import "server-only";

import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type { Json } from "@/types/database.types";

import { normalizeProviderImportRecord } from "./normalize";
import type {
  NormalizedProviderImportRecord,
  ProviderImportSourceRecord,
} from "./types";

export type ProviderImportResult = Readonly<{
  recordId: string;
  outcome: "inserted" | "existing" | "unknown";
  normalized: NormalizedProviderImportRecord;
  status: string;
  validationErrors: readonly string[];
}>;

export async function ingestProviderImportRecord(
  input: Readonly<{
    sourceKey: unknown;
    sourceRunId: unknown;
    record: ProviderImportSourceRecord;
  }>,
): Promise<ProviderImportResult> {
  await requireCurrentPlatformRole("admin");
  const sourceKey =
    typeof input.sourceKey === "string" ? input.sourceKey.trim() : "";
  const sourceRunId =
    typeof input.sourceRunId === "string" ? input.sourceRunId.trim() : "";
  const normalized = normalizeProviderImportRecord(input.record);
  if (!sourceKey || sourceKey.length > 120) {
    throw new AppError(
      "provider_import_failed",
      "The import source is invalid.",
    );
  }
  if (!sourceRunId || sourceRunId.length > 200) {
    throw new AppError("provider_import_failed", "The import run is invalid.");
  }
  if (!normalized.sourceRecordId) {
    throw new AppError(
      "provider_import_failed",
      "The source record is invalid.",
    );
  }

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc(
      "ingest_provider_import_record_result",
      {
        p_source_key: sourceKey,
        p_source_run_id: sourceRunId,
        p_source_record_id: normalized.sourceRecordId,
        p_source_url: normalized.sourceUrl ?? "",
        p_raw_payload: normalized.rawPayload as Json,
        p_normalized_slug: normalized.normalizedSlug ?? "",
        p_normalized_name: normalized.normalizedName ?? "",
        p_description: normalized.normalizedDescription ?? "",
        p_category: normalized.normalizedCategory ?? "",
        p_locality: normalized.normalizedLocality ?? "",
        p_website_url: normalized.normalizedWebsiteUrl ?? "",
        p_dedupe_key: normalized.dedupeKey ?? "",
        p_validation_errors: [...normalized.validationErrors],
        p_alternate_name: normalized.normalizedAlternateName ?? "",
        p_name_zh: normalized.normalizedNameZh ?? "",
        p_description_zh: normalized.normalizedDescriptionZh ?? "",
        p_category_zh: normalized.normalizedCategoryZh ?? "",
        p_activity_types: normalized.normalizedActivityTypes
          ? [...normalized.normalizedActivityTypes]
          : undefined,
        p_audience_age_min: normalized.normalizedAudienceAgeMin ?? undefined,
        p_audience_age_max: normalized.normalizedAudienceAgeMax ?? undefined,
        p_region: normalized.normalizedRegion ?? "",
        p_service_area: normalized.normalizedServiceArea ?? "",
        p_public_address: normalized.normalizedPublicAddress ?? "",
        p_public_phone: normalized.normalizedPublicPhone ?? "",
        p_public_email: normalized.normalizedPublicEmail ?? "",
        p_social_links: normalized.normalizedSocialLinks as Json | null,
        p_logo_url: normalized.normalizedLogoUrl ?? "",
        p_cover_image_url: normalized.normalizedCoverImageUrl ?? "",
      },
    );
    if (
      error ||
      (typeof data !== "string" &&
        (typeof data !== "object" || data === null || Array.isArray(data)))
    ) {
      throw new AppError("provider_import_failed", "Provider import failed.", {
        cause: error,
      });
    }
    const result: Record<string, unknown> =
      typeof data === "string"
        ? { record_id: data }
        : (data as Record<string, unknown>);
    return {
      recordId: typeof result.record_id === "string" ? result.record_id : "",
      outcome:
        result.outcome === "inserted" || result.outcome === "existing"
          ? result.outcome
          : "unknown",
      normalized,
      status: typeof result.status === "string" ? result.status : "unknown",
      validationErrors: Array.isArray(result.validation_errors)
        ? result.validation_errors.filter(
            (item): item is string => typeof item === "string",
          )
        : [...normalized.validationErrors],
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("provider_import_failed", "Provider import failed.", {
      cause: error,
    });
  }
}
