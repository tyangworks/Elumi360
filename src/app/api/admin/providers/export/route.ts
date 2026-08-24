import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireCurrentPlatformRole } from "@/modules/authorization/server/require-current-platform-role";
import { recordAdminAuditEvent } from "@/modules/admin/audit/server";
import { csvCell } from "@/modules/admin/imports/csv";
import {
  PROVIDER_INTAKE_CONTRACT_VERSION,
  serializeProviderLocations,
} from "@/modules/providers/import/contract";
import type { CanonicalProviderLocation } from "@/modules/providers/import/contract";

const columns = [
  "contract_version",
  "id",
  "source_record_id",
  "source_url",
  "source_key",
  "source_run_id",
  "slug",
  "name",
  "name_zh",
  "alternate_name",
  "description",
  "description_zh",
  "category",
  "category_zh",
  "locality",
  "region",
  "service_area",
  "public_address",
  "public_phone",
  "public_email",
  "website_url",
  "activity_types",
  "audience_age_min",
  "audience_age_max",
  "social_links",
  "logo_url",
  "cover_image_url",
  "locations",
  "status",
  "created_at",
  "updated_at",
] as const;
const providerColumns = columns.filter(
  (
    column,
  ): column is Exclude<
    (typeof columns)[number],
    | "contract_version"
    | "locations"
    | "source_url"
    | "source_record_id"
    | "source_key"
    | "source_run_id"
  > =>
    ![
      "contract_version",
      "locations",
      "source_url",
      "source_record_id",
      "source_key",
      "source_run_id",
    ].includes(column),
);
export async function GET(request: Request) {
  const correlationId = crypto.randomUUID();
  try {
    await requireCurrentPlatformRole("admin");
    const client = await createSupabaseServerClient();
    const params = new URL(request.url).searchParams;
    const query =
      params
        .get("q")
        ?.replace(/[(),]/gu, " ")
        .replace(/[%*_]/gu, " ")
        .trim()
        .slice(0, 80) ?? "";
    const status = params.get("status");
    let builder = client
      .from("providers")
      .select(providerColumns.join(","))
      .order("name", { ascending: true })
      .order("id", { ascending: true });
    if (query)
      builder = builder.or(`name.ilike.%${query}%,slug.ilike.%${query}%`);
    if (status === "active" || status === "inactive")
      builder = builder.eq("status", status);
    const [result, importsResult] = await Promise.all([
      builder,
      client.rpc("get_admin_import_records"),
    ]);
    if (result.error || importsResult.error) {
      const audited = await recordAdminAuditEvent({
        action: "export",
        targetType: "provider",
        outcome: "failed",
        correlationId,
        summary: { reason: "query_failed" },
      });
      if (audited === false)
        return NextResponse.json({ error: "export_failed" }, { status: 500 });
      return NextResponse.json({ error: "export_failed" }, { status: 500 });
    }
    const lines = [columns.join(",")];
    const providers = (result.data ?? []) as unknown as Array<
      Record<string, unknown>
    >;
    const provenance = new Map<string, Record<string, unknown>>();
    for (const record of importsResult.data ?? []) {
      if (!record.provider_id) continue;
      const existing = provenance.get(record.provider_id);
      if (
        !existing ||
        (!existing.source_url && record.source_url) ||
        (!existing.source_record_id && record.source_record_id)
      ) {
        provenance.set(record.provider_id, record);
      }
    }
    const locationResults = await Promise.all(
      providers.map(async (provider) => {
        const { data, error } = await client.rpc("admin_list_locations", {
          p_provider_id: String(provider.id),
        });
        return [String(provider.id), error ? [] : (data ?? [])] as const;
      }),
    );
    const locationsByProvider = new Map(locationResults);
    for (const provider of providers)
      lines.push(
        columns
          .map((column) =>
            csvCell(
              column === "contract_version"
                ? PROVIDER_INTAKE_CONTRACT_VERSION
                : column === "locations"
                  ? serializeProviderLocations(
                      (locationsByProvider.get(String(provider.id)) ??
                        []) as readonly CanonicalProviderLocation[],
                    )
                  : column === "source_record_id"
                    ? (provenance.get(String(provider.id))?.source_record_id ??
                      provider.id)
                    : Array.isArray(provider[column])
                      ? provider[column].join("|")
                      : (provider[column] ??
                        provenance.get(String(provider.id))?.[column] ??
                        ""),
            ),
          )
          .join(","),
      );
    const audit = await client.rpc("record_admin_audit_event", {
      p_action: "export",
      p_target_type: "provider",
      p_correlation_id: correlationId,
      p_outcome: "success",
      p_summary: {
        count: providers.length,
        filtered: Boolean(query || status),
        status: status === "active" || status === "inactive" ? status : null,
      },
    });
    if (audit.error)
      return NextResponse.json({ error: "export_failed" }, { status: 500 });
    return new NextResponse(`\uFEFF${lines.join("\r\n")}\r\n`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="elumi360-providers.csv"',
        "cache-control": "no-store",
      },
    });
  } catch {
    const audited = await recordAdminAuditEvent({
      action: "export",
      targetType: "provider",
      correlationId,
      outcome: "failed",
      summary: { reason: "export_failed" },
    });
    if (!audited)
      return NextResponse.json({ error: "export_failed" }, { status: 500 });
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
}
