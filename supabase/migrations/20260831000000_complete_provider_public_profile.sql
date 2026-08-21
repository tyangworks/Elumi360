alter table public.providers
  add column alternate_name text,
  add column name_zh text,
  add column description_zh text,
  add column category_zh text,
  add column activity_types text[],
  add column audience_age_min smallint,
  add column audience_age_max smallint,
  add column region text,
  add column service_area text,
  add column public_address text,
  add column public_phone text,
  add column public_email text,
  add column social_links jsonb,
  add column logo_url text,
  add column cover_image_url text;

alter table public.provider_import_records
  add column normalized_alternate_name text,
  add column normalized_name_zh text,
  add column normalized_description_zh text,
  add column normalized_category_zh text,
  add column normalized_activity_types text[],
  add column normalized_audience_age_min smallint,
  add column normalized_audience_age_max smallint,
  add column normalized_region text,
  add column normalized_service_area text,
  add column normalized_public_address text,
  add column normalized_public_phone text,
  add column normalized_public_email text,
  add column normalized_social_links jsonb,
  add column normalized_logo_url text,
  add column normalized_cover_image_url text;

alter table public.providers
  add constraint providers_alternate_name_check check (alternate_name is null or (char_length(alternate_name) between 1 and 200 and alternate_name = btrim(alternate_name))),
  add constraint providers_name_zh_check check (name_zh is null or (char_length(name_zh) between 1 and 200 and name_zh = btrim(name_zh))),
  add constraint providers_description_zh_check check (description_zh is null or (char_length(description_zh) between 1 and 2000 and description_zh = btrim(description_zh))),
  add constraint providers_category_zh_check check (category_zh is null or (char_length(category_zh) between 1 and 120 and category_zh = btrim(category_zh))),
  add constraint providers_activity_types_check check (activity_types is null or (cardinality(activity_types) between 1 and 12)),
  add constraint providers_audience_age_check check (audience_age_min is null or (audience_age_min between 0 and 125 and (audience_age_max is null or audience_age_min <= audience_age_max))),
  add constraint providers_audience_age_max_check check (audience_age_max is null or audience_age_max between 0 and 125),
  add constraint providers_region_check check (region is null or (char_length(region) between 1 and 120 and region = btrim(region))),
  add constraint providers_service_area_check check (service_area is null or (char_length(service_area) between 1 and 500 and service_area = btrim(service_area))),
  add constraint providers_public_address_check check (public_address is null or (char_length(public_address) between 1 and 500 and public_address = btrim(public_address))),
  add constraint providers_public_phone_check check (public_phone is null or (char_length(public_phone) between 3 and 40 and public_phone = btrim(public_phone) and public_phone ~ '^[+0-9(). -]+$')),
  add constraint providers_public_email_check check (public_email is null or (char_length(public_email) between 3 and 320 and public_email = btrim(public_email) and public_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  add constraint providers_social_links_check check (social_links is null or jsonb_typeof(social_links) = 'object'),
  add constraint providers_logo_url_check check (logo_url is null or (char_length(logo_url) between 1 and 2048 and logo_url = btrim(logo_url) and logo_url ~* '^https?://[^[:space:]]+$')),
  add constraint providers_cover_image_url_check check (cover_image_url is null or (char_length(cover_image_url) between 1 and 2048 and cover_image_url = btrim(cover_image_url) and cover_image_url ~* '^https?://[^[:space:]]+$'));

alter table public.provider_import_records
  add constraint provider_import_records_social_links_check check (normalized_social_links is null or jsonb_typeof(normalized_social_links) = 'object');

drop function public.ingest_provider_import_record(text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb);

create function public.ingest_provider_import_record(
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
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_batch_id uuid; v_record_id uuid; v_provider_id uuid; v_status public.provider_import_record_status;
  v_source_key text := btrim(coalesce(p_source_key, ''));
  v_source_run_id text := btrim(coalesce(p_source_run_id, ''));
  v_source_record_id text := btrim(coalesce(p_source_record_id, ''));
  v_source_url text := nullif(btrim(coalesce(p_source_url, '')), '');
  v_dedupe_key text := nullif(btrim(coalesce(p_dedupe_key, '')), '');
  v_errors jsonb := case when pg_catalog.jsonb_typeof(p_validation_errors) = 'array' then p_validation_errors else pg_catalog.jsonb_build_array('invalid_validation_errors') end;
  v_raw jsonb := case when pg_catalog.jsonb_typeof(p_raw_payload) = 'object' then p_raw_payload else '{}'::jsonb end;
  v_slug text := nullif(pg_catalog.btrim(coalesce(p_normalized_slug, '')), '');
  v_name text := nullif(pg_catalog.btrim(coalesce(p_normalized_name, '')), '');
  v_alt text := nullif(pg_catalog.btrim(coalesce(p_alternate_name, '')), '');
  v_name_zh text := nullif(pg_catalog.btrim(coalesce(p_name_zh, '')), '');
  v_description text := nullif(pg_catalog.btrim(coalesce(p_description, '')), '');
  v_description_zh text := nullif(pg_catalog.btrim(coalesce(p_description_zh, '')), '');
  v_category text := nullif(pg_catalog.btrim(coalesce(p_category, '')), '');
  v_category_zh text := nullif(pg_catalog.btrim(coalesce(p_category_zh, '')), '');
  v_locality text := nullif(pg_catalog.btrim(coalesce(p_locality, '')), '');
  v_website text := nullif(pg_catalog.btrim(coalesce(p_website_url, '')), '');
  v_region text := nullif(pg_catalog.btrim(coalesce(p_region, '')), '');
  v_service_area text := nullif(pg_catalog.btrim(coalesce(p_service_area, '')), '');
  v_address text := nullif(pg_catalog.btrim(coalesce(p_public_address, '')), '');
  v_phone text := nullif(pg_catalog.btrim(coalesce(p_public_phone, '')), '');
  v_email text := nullif(pg_catalog.btrim(coalesce(p_public_email, '')), '');
  v_logo text := nullif(pg_catalog.btrim(coalesce(p_logo_url, '')), '');
  v_cover text := nullif(pg_catalog.btrim(coalesce(p_cover_image_url, '')), '');
  v_social jsonb := case when pg_catalog.jsonb_typeof(p_social_links) = 'object' then p_social_links else null end;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Import authorization denied.'; end if;
  if pg_catalog.jsonb_typeof(p_raw_payload) <> 'object' then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_raw_payload'); end if;
  if char_length(v_source_key) not between 1 and 120 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_key'); v_source_key := '__invalid_source_' || md5(coalesce(p_source_key, '')); end if;
  if char_length(v_source_run_id) not between 1 and 200 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_run_id'); v_source_run_id := '__invalid_run_' || md5(coalesce(p_source_run_id, '')); end if;
  if char_length(v_source_record_id) not between 1 and 200 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_record_id'); v_source_record_id := '__invalid_record_' || md5(coalesce(p_source_record_id, '') || ':' || coalesce(p_source_key, '') || ':' || coalesce(p_source_run_id, '')); end if;
  if v_source_url is not null and (char_length(v_source_url) > 2048 or v_source_url !~* '^https?://[^[:space:]]+$') then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_url'); v_source_url := null; end if;
  if v_dedupe_key is not null and char_length(v_dedupe_key) > 200 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_dedupe_key'); v_dedupe_key := null; end if;
  if v_slug is null or char_length(v_slug) > 120 or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_slug'); v_slug := null; end if;
  if v_name is null or char_length(v_name) > 200 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_name'); v_name := null; end if;
  if v_description is not null and char_length(v_description) > 2000 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_description'); v_description := null; end if;
  if v_category is not null and char_length(v_category) > 120 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_category'); v_category := null; end if;
  if v_locality is not null and char_length(v_locality) > 160 then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_locality'); v_locality := null; end if;
  if v_website is not null and (char_length(v_website) > 2048 or v_website !~* '^https?://[^[:space:]]+$') then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_website_url'); v_website := null; end if;
  if v_email is not null and (char_length(v_email) > 320 or v_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_public_email'); v_email := null; end if;
  if v_phone is not null and (char_length(v_phone) > 40 or v_phone !~ '^[+0-9(). -]+$') then v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_public_phone'); v_phone := null; end if;
  insert into public.provider_import_batches (source_key, source_run_id) values (v_source_key, v_source_run_id) on conflict (source_key, source_run_id) do nothing;
  select id into v_batch_id from public.provider_import_batches where source_key = v_source_key and source_run_id = v_source_run_id;
  select id into v_record_id from public.provider_import_records where batch_id = v_batch_id and source_record_id = v_source_record_id;
  if v_record_id is not null then return v_record_id; end if;
  if v_errors = '[]'::jsonb then
    insert into public.providers (slug, name, alternate_name, name_zh, description, description_zh, category, category_zh, locality, region, service_area, website_url, public_address, public_phone, public_email, social_links, logo_url, cover_image_url, activity_types, audience_age_min, audience_age_max, status)
    values (v_slug, v_name, v_alt, v_name_zh, v_description, v_description_zh, v_category, v_category_zh, v_locality, v_region, v_service_area, v_website, v_address, v_phone, v_email, v_social, v_logo, v_cover, p_activity_types, p_audience_age_min, p_audience_age_max, 'inactive')
    on conflict (slug) do nothing returning id into v_provider_id;
    if v_provider_id is null then select id into v_provider_id from public.providers where slug = v_slug; v_status := 'duplicate'; else v_status := 'pending'; end if;
  else v_status := 'invalid'; end if;
  insert into public.provider_import_records (batch_id, source_record_id, source_url, raw_payload, normalized_slug, normalized_name, normalized_alternate_name, normalized_name_zh, normalized_description, normalized_description_zh, normalized_category, normalized_category_zh, normalized_locality, normalized_region, normalized_service_area, normalized_website_url, normalized_public_address, normalized_public_phone, normalized_public_email, normalized_social_links, normalized_logo_url, normalized_cover_image_url, normalized_activity_types, normalized_audience_age_min, normalized_audience_age_max, dedupe_key, status, validation_errors, provider_id)
  values (v_batch_id, v_source_record_id, v_source_url, v_raw, case when v_status <> 'invalid' then v_slug end, case when v_status <> 'invalid' then v_name end, case when v_status <> 'invalid' then v_alt end, case when v_status <> 'invalid' then v_name_zh end, case when v_status <> 'invalid' then v_description end, case when v_status <> 'invalid' then v_description_zh end, case when v_status <> 'invalid' then v_category end, case when v_status <> 'invalid' then v_category_zh end, case when v_status <> 'invalid' then v_locality end, case when v_status <> 'invalid' then v_region end, case when v_status <> 'invalid' then v_service_area end, case when v_status <> 'invalid' then v_website end, case when v_status <> 'invalid' then v_address end, case when v_status <> 'invalid' then v_phone end, case when v_status <> 'invalid' then v_email end, case when v_status <> 'invalid' then v_social end, case when v_status <> 'invalid' then v_logo end, case when v_status <> 'invalid' then v_cover end, case when v_status <> 'invalid' then p_activity_types end, case when v_status <> 'invalid' then p_audience_age_min end, case when v_status <> 'invalid' then p_audience_age_max end, v_dedupe_key, v_status, v_errors, v_provider_id) on conflict (batch_id, source_record_id) do nothing returning id into v_record_id;
  if v_record_id is null then select id into v_record_id from public.provider_import_records where batch_id = v_batch_id and source_record_id = v_source_record_id; end if;
  return v_record_id;
end; $$;

revoke all on function public.ingest_provider_import_record(text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb, text, text, text, text, text[], smallint, smallint, text, text, text, text, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.ingest_provider_import_record(text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb, text, text, text, text, text[], smallint, smallint, text, text, text, text, text, jsonb, text, text) to authenticated;
