import "server-only";

import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import type { Json } from "@/types/database.types";

import {
  deriveGeneratedSourceRecordId,
  normalizeProviderImportRecord,
} from "./normalize";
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
  const effectiveSourceRecordId =
    normalized.sourceRecordId ??
    deriveGeneratedSourceRecordId(sourceKey, sourceRunId, normalized);
  const normalizedForPersistence = {
    ...normalized,
    sourceRecordId: effectiveSourceRecordId,
  };

  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc(
      "ingest_provider_import_record_result",
      {
        p_source_key: sourceKey,
        p_source_run_id: sourceRunId,
        p_source_record_id: normalizedForPersistence.sourceRecordId,
        p_source_url: normalizedForPersistence.sourceUrl ?? "",
        p_raw_payload: normalizedForPersistence.rawPayload as Json,
        p_normalized_slug: normalizedForPersistence.normalizedSlug ?? "",
        p_normalized_name: normalizedForPersistence.normalizedName ?? "",
        p_description: normalizedForPersistence.normalizedDescription ?? "",
        p_category: normalizedForPersistence.normalizedCategory ?? "",
        p_locality: normalizedForPersistence.normalizedLocality ?? "",
        p_website_url: normalizedForPersistence.normalizedWebsiteUrl ?? "",
        p_dedupe_key: normalizedForPersistence.dedupeKey ?? "",
        p_validation_errors: [...normalizedForPersistence.validationErrors],
        p_alternate_name:
          normalizedForPersistence.normalizedAlternateName ?? "",
        p_name_zh: normalizedForPersistence.normalizedNameZh ?? "",
        p_description_zh:
          normalizedForPersistence.normalizedDescriptionZh ?? "",
        p_category_zh: normalizedForPersistence.normalizedCategoryZh ?? "",
        p_activity_types: normalizedForPersistence.normalizedActivityTypes
          ? [...normalizedForPersistence.normalizedActivityTypes]
          : undefined,
        p_audience_age_min:
          normalizedForPersistence.normalizedAudienceAgeMin ?? undefined,
        p_audience_age_max:
          normalizedForPersistence.normalizedAudienceAgeMax ?? undefined,
        p_region: normalizedForPersistence.normalizedRegion ?? "",
        p_service_area: normalizedForPersistence.normalizedServiceArea ?? "",
        p_public_address:
          normalizedForPersistence.normalizedPublicAddress ?? "",
        p_public_phone: normalizedForPersistence.normalizedPublicPhone ?? "",
        p_public_email: normalizedForPersistence.normalizedPublicEmail ?? "",
        p_social_links:
          normalizedForPersistence.normalizedSocialLinks as Json | null,
        p_logo_url: normalizedForPersistence.normalizedLogoUrl ?? "",
        p_cover_image_url:
          normalizedForPersistence.normalizedCoverImageUrl ?? "",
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
    if (normalizedForPersistence.normalizedLocations !== null) {
      const providerLookup = await client.rpc("admin_find_provider_by_slug", {
        p_slug: normalizedForPersistence.normalizedSlug ?? "",
      });
      if (providerLookup.error || typeof providerLookup.data !== "string") {
        throw new AppError(
          "provider_import_failed",
          "Provider locations could not be resolved.",
          { cause: providerLookup.error },
        );
      }
      const locationsResult = await client.rpc(
        "admin_upsert_provider_locations",
        {
          p_provider_id: providerLookup.data,
          p_locations:
            normalizedForPersistence.normalizedLocations as unknown as Json,
        },
      );
      if (locationsResult.error || typeof locationsResult.data !== "number") {
        throw new AppError(
          "provider_import_failed",
          "Provider locations could not be persisted.",
          { cause: locationsResult.error },
        );
      }
    }
    return {
      recordId: typeof result.record_id === "string" ? result.record_id : "",
      outcome:
        result.outcome === "inserted" || result.outcome === "existing"
          ? result.outcome
          : "unknown",
      normalized: normalizedForPersistence,
      status: typeof result.status === "string" ? result.status : "unknown",
      validationErrors: Array.isArray(result.validation_errors)
        ? result.validation_errors.filter(
            (item): item is string => typeof item === "string",
          )
        : [...normalizedForPersistence.validationErrors],
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("provider_import_failed", "Provider import failed.", {
      cause: error,
    });
  }
}
