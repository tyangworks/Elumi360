drop function public.ingest_provider_import_record(
  text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb
);

create function public.ingest_provider_import_record(
  p_source_key text,
  p_source_run_id text,
  p_source_record_id text,
  p_source_url text,
  p_raw_payload jsonb,
  p_normalized_slug text,
  p_normalized_name text,
  p_description text,
  p_category text,
  p_locality text,
  p_website_url text,
  p_dedupe_key text,
  p_validation_errors jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batch_id uuid;
  v_record_id uuid;
  v_provider_id uuid;
  v_status public.provider_import_record_status;
  v_errors jsonb := '[]'::jsonb;
  v_raw_payload jsonb := '{}'::jsonb;
  v_source_key text := pg_catalog.btrim(coalesce(p_source_key, ''));
  v_source_run_id text := pg_catalog.btrim(coalesce(p_source_run_id, ''));
  v_source_record_id text := pg_catalog.btrim(coalesce(p_source_record_id, ''));
  v_source_url text := nullif(pg_catalog.btrim(coalesce(p_source_url, '')), '');
  v_slug text := nullif(pg_catalog.btrim(coalesce(p_normalized_slug, '')), '');
  v_name text := nullif(pg_catalog.btrim(coalesce(p_normalized_name, '')), '');
  v_description text := nullif(pg_catalog.btrim(coalesce(p_description, '')), '');
  v_category text := nullif(pg_catalog.btrim(coalesce(p_category, '')), '');
  v_locality text := nullif(pg_catalog.btrim(coalesce(p_locality, '')), '');
  v_website_url text := nullif(pg_catalog.btrim(coalesce(p_website_url, '')), '');
  v_dedupe_key text := nullif(pg_catalog.btrim(coalesce(p_dedupe_key, '')), '');
  v_valid boolean;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Import authorization denied.';
  end if;

  if pg_catalog.jsonb_typeof(p_validation_errors) = 'array' then
    v_errors := p_validation_errors;
  else
    v_errors := pg_catalog.jsonb_build_array('invalid_validation_errors');
  end if;

  if pg_catalog.jsonb_typeof(p_raw_payload) = 'object' then
    v_raw_payload := p_raw_payload;
  else
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_raw_payload');
  end if;

  if pg_catalog.char_length(v_source_key) not between 1 and 120
    or v_source_key <> pg_catalog.btrim(coalesce(p_source_key, '')) then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_key');
    v_source_key := '__invalid_source_' || pg_catalog.md5(coalesce(p_source_key, ''));
  end if;
  if pg_catalog.char_length(v_source_run_id) not between 1 and 200
    or v_source_run_id <> pg_catalog.btrim(coalesce(p_source_run_id, '')) then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_run_id');
    v_source_run_id := '__invalid_run_' || pg_catalog.md5(coalesce(p_source_run_id, ''));
  end if;
  if pg_catalog.char_length(v_source_record_id) not between 1 and 200
    or v_source_record_id <> pg_catalog.btrim(coalesce(p_source_record_id, '')) then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_record_id');
    v_source_record_id := '__invalid_record_' || pg_catalog.md5(
      coalesce(p_source_record_id, '') || ':' || coalesce(p_source_key, '') || ':' || coalesce(p_source_run_id, '')
    );
  end if;

  if v_source_url is not null and (
    pg_catalog.char_length(v_source_url) > 2048
    or v_source_url !~* '^https?://[^[:space:]]+$'
  ) then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_source_url');
    v_source_url := null;
  end if;
  if v_slug is null or pg_catalog.char_length(v_slug) > 120
    or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_slug');
    v_slug := null;
  end if;
  if v_name is null or pg_catalog.char_length(v_name) > 200 then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_name');
    v_name := null;
  end if;
  if v_description is not null and pg_catalog.char_length(v_description) > 2000 then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_description');
    v_description := null;
  end if;
  if v_category is not null and pg_catalog.char_length(v_category) > 120 then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_category');
    v_category := null;
  end if;
  if v_locality is not null and pg_catalog.char_length(v_locality) > 160 then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_locality');
    v_locality := null;
  end if;
  if v_website_url is not null and (
    pg_catalog.char_length(v_website_url) > 2048
    or v_website_url !~* '^https?://[^[:space:]]+$'
  ) then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_website_url');
    v_website_url := null;
  end if;
  if v_dedupe_key is not null and pg_catalog.char_length(v_dedupe_key) > 200 then
    v_errors := v_errors || pg_catalog.jsonb_build_array('invalid_dedupe_key');
    v_dedupe_key := null;
  end if;

  v_valid := v_errors = '[]'::jsonb and v_slug is not null and v_name is not null;

  insert into public.provider_import_batches (source_key, source_run_id)
  values (v_source_key, v_source_run_id)
  on conflict (source_key, source_run_id) do nothing;
  select id into v_batch_id from public.provider_import_batches
  where source_key = v_source_key and source_run_id = v_source_run_id;

  if v_valid then
    insert into public.providers (slug, name, description, category, locality, website_url, status)
    values (v_slug, v_name, v_description, v_category, v_locality, v_website_url, 'inactive')
    on conflict (slug) do nothing returning id into v_provider_id;
    if v_provider_id is null then
      select id into v_provider_id from public.providers where slug = v_slug;
      v_status := 'duplicate';
    else
      v_status := 'pending';
    end if;
  else
    v_status := 'invalid';
  end if;

  insert into public.provider_import_records (
    batch_id, source_record_id, source_url, raw_payload, normalized_slug,
    normalized_name, normalized_description, normalized_category,
    normalized_locality, normalized_website_url, dedupe_key, status,
    validation_errors, provider_id
  ) values (
    v_batch_id, v_source_record_id, v_source_url, v_raw_payload,
    case when v_valid then v_slug else null end,
    case when v_valid then v_name else null end,
    case when v_valid then v_description else null end,
    case when v_valid then v_category else null end,
    case when v_valid then v_locality else null end,
    case when v_valid then v_website_url else null end,
    case when v_valid then v_dedupe_key else null end,
    v_status, v_errors, v_provider_id
  ) on conflict (batch_id, source_record_id) do nothing returning id into v_record_id;

  if v_record_id is null then
    select id into v_record_id from public.provider_import_records
    where batch_id = v_batch_id and source_record_id = v_source_record_id;
  end if;
  return v_record_id;
end;
$$;

revoke all on function public.ingest_provider_import_record(
  text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb
) from public, anon, authenticated;
grant execute on function public.ingest_provider_import_record(
  text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb
) to authenticated;
