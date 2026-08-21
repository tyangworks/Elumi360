alter table public.providers
  add column description text,
  add column category text,
  add column locality text,
  add column website_url text;

alter table public.providers
  add constraint providers_description_check check (
    description is null or (
      pg_catalog.char_length(description) between 1 and 2000
      and description = pg_catalog.btrim(description)
    )
  ),
  add constraint providers_category_check check (
    category is null or (
      pg_catalog.char_length(category) between 1 and 120
      and category = pg_catalog.btrim(category)
    )
  ),
  add constraint providers_locality_check check (
    locality is null or (
      pg_catalog.char_length(locality) between 1 and 160
      and locality = pg_catalog.btrim(locality)
    )
  ),
  add constraint providers_website_url_check check (
    website_url is null or (
      pg_catalog.char_length(website_url) between 1 and 2048
      and website_url = pg_catalog.btrim(website_url)
      and website_url ~* '^https?://[^[:space:]]+$'
    )
  );

alter table public.provider_import_records
  add column normalized_description text,
  add column normalized_category text,
  add column normalized_locality text,
  add column normalized_website_url text;

alter table public.provider_import_records
  add constraint provider_import_records_description_check check (
    normalized_description is null or (
      pg_catalog.char_length(normalized_description) between 1 and 2000
      and normalized_description = pg_catalog.btrim(normalized_description)
    )
  ),
  add constraint provider_import_records_category_check check (
    normalized_category is null or (
      pg_catalog.char_length(normalized_category) between 1 and 120
      and normalized_category = pg_catalog.btrim(normalized_category)
    )
  ),
  add constraint provider_import_records_locality_check check (
    normalized_locality is null or (
      pg_catalog.char_length(normalized_locality) between 1 and 160
      and normalized_locality = pg_catalog.btrim(normalized_locality)
    )
  ),
  add constraint provider_import_records_website_url_check check (
    normalized_website_url is null or (
      pg_catalog.char_length(normalized_website_url) between 1 and 2048
      and normalized_website_url = pg_catalog.btrim(normalized_website_url)
      and normalized_website_url ~* '^https?://[^[:space:]]+$'
    )
  );

drop function public.ingest_provider_import_record(
  text, text, text, text, jsonb, text, text, text, jsonb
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
  v_errors jsonb := coalesce(p_validation_errors, '[]'::jsonb);
  v_valid boolean;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Import authorization denied.';
  end if;

  insert into public.provider_import_batches (source_key, source_run_id)
  values (pg_catalog.btrim(p_source_key), pg_catalog.btrim(p_source_run_id))
  on conflict (source_key, source_run_id) do nothing;

  select id into v_batch_id from public.provider_import_batches
  where source_key = pg_catalog.btrim(p_source_key)
    and source_run_id = pg_catalog.btrim(p_source_run_id);

  select id into v_record_id from public.provider_import_records
  where batch_id = v_batch_id and source_record_id = pg_catalog.btrim(p_source_record_id);
  if v_record_id is not null then return v_record_id; end if;

  v_valid := pg_catalog.jsonb_typeof(v_errors) = 'array'
    and v_errors = '[]'::jsonb
    and p_normalized_slug is not null and p_normalized_name is not null
    and pg_catalog.char_length(p_normalized_slug) between 1 and 120
    and p_normalized_slug = pg_catalog.btrim(p_normalized_slug)
    and p_normalized_slug = pg_catalog.lower(p_normalized_slug)
    and p_normalized_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and pg_catalog.char_length(p_normalized_name) between 1 and 200
    and p_normalized_name = pg_catalog.btrim(p_normalized_name);

  if not v_valid then
    v_status := 'invalid';
    if v_errors = '[]'::jsonb then v_errors := pg_catalog.jsonb_build_array('invalid_normalized_identity'); end if;
  else
    insert into public.providers (slug, name, description, category, locality, website_url, status)
    values (p_normalized_slug, p_normalized_name,
      nullif(pg_catalog.btrim(p_description), ''), nullif(pg_catalog.btrim(p_category), ''),
      nullif(pg_catalog.btrim(p_locality), ''), nullif(pg_catalog.btrim(p_website_url), ''), 'inactive')
    on conflict (slug) do nothing returning id into v_provider_id;
    if v_provider_id is null then
      select id into v_provider_id from public.providers where slug = p_normalized_slug;
      v_status := 'duplicate';
    else v_status := 'pending'; end if;
  end if;

  insert into public.provider_import_records (
    batch_id, source_record_id, source_url, raw_payload, normalized_slug,
    normalized_name, normalized_description, normalized_category,
    normalized_locality, normalized_website_url, dedupe_key, status,
    validation_errors, provider_id
  ) values (
    v_batch_id, pg_catalog.btrim(p_source_record_id), nullif(pg_catalog.btrim(p_source_url), ''),
    coalesce(p_raw_payload, '{}'::jsonb), case when v_valid then p_normalized_slug else null end,
    case when v_valid then p_normalized_name else null end,
    case when v_valid then nullif(pg_catalog.btrim(p_description), '') else null end,
    case when v_valid then nullif(pg_catalog.btrim(p_category), '') else null end,
    case when v_valid then nullif(pg_catalog.btrim(p_locality), '') else null end,
    case when v_valid then nullif(pg_catalog.btrim(p_website_url), '') else null end,
    nullif(pg_catalog.btrim(p_dedupe_key), ''), v_status, v_errors, v_provider_id
  ) returning id into v_record_id;
  return v_record_id;
end;
$$;

revoke all on function public.ingest_provider_import_record(
  text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb
) from public, anon, authenticated;
grant execute on function public.ingest_provider_import_record(
  text, text, text, text, jsonb, text, text, text, text, text, text, text, jsonb
) to authenticated;
