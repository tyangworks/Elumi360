create or replace function public.ingest_provider_import_record_result(
  p_source_key text, p_source_run_id text, p_source_record_id text, p_source_url text,
  p_raw_payload jsonb, p_normalized_slug text, p_normalized_name text,
  p_description text, p_category text, p_locality text, p_website_url text,
  p_dedupe_key text, p_validation_errors jsonb, p_alternate_name text default '',
  p_name_zh text default '', p_description_zh text default '', p_category_zh text default '',
  p_activity_types text[] default null, p_audience_age_min smallint default null,
  p_audience_age_max smallint default null, p_region text default '', p_service_area text default '',
  p_public_address text default '', p_public_phone text default '', p_public_email text default '',
  p_social_links jsonb default null, p_logo_url text default '', p_cover_image_url text default ''
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_existing uuid;
  v_record_id uuid;
  v_status public.provider_import_record_status;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Import authorization denied.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      pg_catalog.concat_ws(':', pg_catalog.btrim(coalesce(p_source_key, '')), pg_catalog.btrim(coalesce(p_source_run_id, '')), pg_catalog.btrim(coalesce(p_source_record_id, ''))),
      0
    )
  );
  select r.id into v_existing
  from public.provider_import_records r
  join public.provider_import_batches b on b.id = r.batch_id
  where b.source_key = pg_catalog.btrim(coalesce(p_source_key, ''))
    and b.source_run_id = pg_catalog.btrim(coalesce(p_source_run_id, ''))
    and r.source_record_id = pg_catalog.btrim(coalesce(p_source_record_id, ''));
  select public.ingest_provider_import_record(
    p_source_key, p_source_run_id, p_source_record_id, p_source_url, p_raw_payload,
    p_normalized_slug, p_normalized_name, p_description, p_category, p_locality,
    p_website_url, p_dedupe_key, p_validation_errors, p_alternate_name, p_name_zh,
    p_description_zh, p_category_zh, p_activity_types, p_audience_age_min,
    p_audience_age_max, p_region, p_service_area, p_public_address, p_public_phone,
    p_public_email, p_social_links, p_logo_url, p_cover_image_url
  ) into v_record_id;
  select status into v_status from public.provider_import_records where id = v_record_id;
  return pg_catalog.jsonb_build_object(
    'record_id', v_record_id,
    'outcome', case when v_existing is null then 'inserted' else 'existing' end,
    'status', v_status,
    'validation_errors', coalesce((select validation_errors from public.provider_import_records where id = v_record_id), '[]'::jsonb)
  );
end; $$;

revoke all on function public.ingest_provider_import_record_result(text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb, text, text, text, text, text[], smallint, smallint, text, text, text, text, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.ingest_provider_import_record_result(text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb, text, text, text, text, text[], smallint, smallint, text, text, text, text, text, jsonb, text, text) to authenticated;
