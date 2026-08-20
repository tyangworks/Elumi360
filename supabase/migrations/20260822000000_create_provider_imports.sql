create type public.provider_import_batch_status as enum ('review', 'completed');

create type public.provider_import_record_status as enum (
  'pending',
  'duplicate',
  'invalid'
);

create table public.provider_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_key text not null,
  source_run_id text not null,
  status public.provider_import_batch_status not null default 'review',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique (source_key, source_run_id),
  constraint provider_import_batches_source_key_check check (
    pg_catalog.char_length(source_key) between 1 and 120
    and source_key = pg_catalog.btrim(source_key)
  ),
  constraint provider_import_batches_source_run_id_check check (
    pg_catalog.char_length(source_run_id) between 1 and 200
    and source_run_id = pg_catalog.btrim(source_run_id)
  )
);

create table public.provider_import_records (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.provider_import_batches (id) on delete cascade,
  source_record_id text not null,
  source_url text,
  raw_payload jsonb not null default '{}'::jsonb,
  normalized_slug text,
  normalized_name text,
  dedupe_key text,
  status public.provider_import_record_status not null,
  validation_errors jsonb not null default '[]'::jsonb,
  provider_id uuid references public.providers (id) on delete set null,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique (batch_id, source_record_id),
  constraint provider_import_records_source_record_id_check check (
    pg_catalog.char_length(source_record_id) between 1 and 200
    and source_record_id = pg_catalog.btrim(source_record_id)
  ),
  constraint provider_import_records_source_url_check check (
    source_url is null or (
      pg_catalog.char_length(source_url) between 1 and 2048
      and source_url = pg_catalog.btrim(source_url)
    )
  ),
  constraint provider_import_records_raw_payload_check check (
    pg_catalog.jsonb_typeof(raw_payload) = 'object'
  ),
  constraint provider_import_records_normalized_slug_check check (
    normalized_slug is null or (
      pg_catalog.char_length(normalized_slug) between 1 and 120
      and normalized_slug = pg_catalog.btrim(normalized_slug)
      and normalized_slug = pg_catalog.lower(normalized_slug)
      and normalized_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    )
  ),
  constraint provider_import_records_normalized_name_check check (
    normalized_name is null or (
      pg_catalog.char_length(normalized_name) between 1 and 200
      and normalized_name = pg_catalog.btrim(normalized_name)
    )
  ),
  constraint provider_import_records_dedupe_key_check check (
    dedupe_key is null or (
      pg_catalog.char_length(dedupe_key) between 1 and 200
      and dedupe_key = pg_catalog.btrim(dedupe_key)
    )
  ),
  constraint provider_import_records_validation_errors_check check (
    pg_catalog.jsonb_typeof(validation_errors) = 'array'
  )
);

create function public.set_provider_import_batches_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create function public.set_provider_import_records_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create trigger provider_import_batches_updated_at
before update on public.provider_import_batches
for each row execute function public.set_provider_import_batches_updated_at();

create trigger provider_import_records_updated_at
before update on public.provider_import_records
for each row execute function public.set_provider_import_records_updated_at();

create function public.ingest_provider_import_record(
  p_source_key text,
  p_source_run_id text,
  p_source_record_id text,
  p_source_url text,
  p_raw_payload jsonb,
  p_normalized_slug text,
  p_normalized_name text,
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

  select id
  into v_batch_id
  from public.provider_import_batches
  where source_key = pg_catalog.btrim(p_source_key)
    and source_run_id = pg_catalog.btrim(p_source_run_id);

  select id
  into v_record_id
  from public.provider_import_records
  where batch_id = v_batch_id
    and source_record_id = pg_catalog.btrim(p_source_record_id);

  if v_record_id is not null then
    return v_record_id;
  end if;

  v_valid := (
    pg_catalog.jsonb_typeof(v_errors) = 'array'
    and v_errors = '[]'::jsonb
    and p_normalized_slug is not null
    and p_normalized_name is not null
    and pg_catalog.char_length(p_normalized_slug) between 1 and 120
    and p_normalized_slug = pg_catalog.btrim(p_normalized_slug)
    and p_normalized_slug = pg_catalog.lower(p_normalized_slug)
    and p_normalized_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and pg_catalog.char_length(p_normalized_name) between 1 and 200
    and p_normalized_name = pg_catalog.btrim(p_normalized_name)
  );

  if not v_valid then
    v_status := 'invalid';
    if v_errors = '[]'::jsonb then
      v_errors := pg_catalog.jsonb_build_array('invalid_normalized_identity');
    end if;
  else
    insert into public.providers (slug, name, status)
    values (p_normalized_slug, p_normalized_name, 'inactive')
    on conflict (slug) do nothing
    returning id into v_provider_id;

    if v_provider_id is null then
      select id into v_provider_id
      from public.providers
      where slug = p_normalized_slug;
      v_status := 'duplicate';
    else
      v_status := 'pending';
    end if;
  end if;

  insert into public.provider_import_records (
    batch_id,
    source_record_id,
    source_url,
    raw_payload,
    normalized_slug,
    normalized_name,
    dedupe_key,
    status,
    validation_errors,
    provider_id
  )
  values (
    v_batch_id,
    pg_catalog.btrim(p_source_record_id),
    nullif(pg_catalog.btrim(p_source_url), ''),
    coalesce(p_raw_payload, '{}'::jsonb),
    case when v_valid then p_normalized_slug else null end,
    case when v_valid then p_normalized_name else null end,
    nullif(pg_catalog.btrim(p_dedupe_key), ''),
    v_status,
    v_errors,
    v_provider_id
  )
  returning id into v_record_id;

  return v_record_id;
end;
$$;

revoke all on table public.provider_import_batches from public, anon, authenticated;
revoke all on table public.provider_import_records from public, anon, authenticated;
revoke all on function public.set_provider_import_batches_updated_at() from public, anon, authenticated;
revoke all on function public.set_provider_import_records_updated_at() from public, anon, authenticated;
revoke all on function public.ingest_provider_import_record(text, text, text, text, jsonb, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.ingest_provider_import_record(text, text, text, text, jsonb, text, text, text, jsonb) to authenticated;

alter table public.provider_import_batches enable row level security;
alter table public.provider_import_records enable row level security;
