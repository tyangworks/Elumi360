create type public.program_status as enum ('draft', 'active', 'published');

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  activity_category_id uuid not null references public.activity_categories(id) on delete restrict,
  slug text not null,
  title_en text not null,
  title_zh text not null,
  short_description_en text,
  short_description_zh text,
  description_en text,
  description_zh text,
  skill_level text,
  age_min smallint,
  age_max smallint,
  media jsonb not null default '[]'::jsonb,
  status public.program_status not null default 'draft',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint programs_slug_check check (slug = pg_catalog.lower(pg_catalog.btrim(slug)) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and pg_catalog.char_length(slug) between 1 and 120),
  constraint programs_title_en_check check (pg_catalog.char_length(title_en) between 1 and 200 and title_en = pg_catalog.btrim(title_en)),
  constraint programs_title_zh_check check (pg_catalog.char_length(title_zh) between 1 and 200 and title_zh = pg_catalog.btrim(title_zh)),
  constraint programs_short_description_en_check check (short_description_en is null or pg_catalog.char_length(short_description_en) between 1 and 320),
  constraint programs_short_description_zh_check check (short_description_zh is null or pg_catalog.char_length(short_description_zh) between 1 and 320),
  constraint programs_description_en_check check (description_en is null or pg_catalog.char_length(description_en) between 1 and 5000),
  constraint programs_description_zh_check check (description_zh is null or pg_catalog.char_length(description_zh) between 1 and 5000),
  constraint programs_age_check check (age_min is null and age_max is null or age_min between 0 and 120 and age_max between 0 and 120 and age_min <= age_max),
  constraint programs_media_check check (pg_catalog.jsonb_typeof(media) = 'array' and pg_catalog.jsonb_array_length(media) <= 12)
);

create unique index programs_provider_slug_unique on public.programs(provider_id, slug);
create index programs_public_index on public.programs(status, provider_id, updated_at desc, id);

create table public.program_locations (
  program_id uuid not null references public.programs(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (program_id, location_id)
);
create index program_locations_location_idx on public.program_locations(location_id, program_id);

create function public.set_programs_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin new.updated_at = pg_catalog.now(); return new; end; $$;
create trigger programs_updated_at before update on public.programs for each row execute function public.set_programs_updated_at();

alter table public.programs enable row level security;
alter table public.program_locations enable row level security;
revoke all on public.programs, public.program_locations from public, anon, authenticated;
grant select on public.programs, public.program_locations to anon, authenticated;

create policy programs_public_read on public.programs for select to anon, authenticated using (
  status = 'published' and exists (
    select 1 from public.providers p join public.activity_categories c on c.id = programs.activity_category_id
    where p.id = programs.provider_id and p.status = 'active' and c.status = 'active'
  )
);
create policy programs_member_read on public.programs for select to authenticated using (
  public.location_is_member(provider_id) or public.has_platform_role('admin'::public.platform_role)
);
create policy program_locations_public_read on public.program_locations for select to anon, authenticated using (
  exists (select 1 from public.programs p where p.id = program_locations.program_id and p.status = 'published')
);
create policy program_locations_member_read on public.program_locations for select to authenticated using (
  exists (select 1 from public.programs p where p.id = program_locations.program_id and (public.location_is_member(p.provider_id) or public.has_platform_role('admin'::public.platform_role)))
);

create or replace function public.program_validate_payload(p_payload jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare v_slug text := pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug'));
begin
  if v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or pg_catalog.char_length(v_slug) not between 1 and 120
    or pg_catalog.char_length(coalesce(p_payload->>'title_en','')) not between 1 and 200
    or pg_catalog.char_length(coalesce(p_payload->>'title_zh','')) not between 1 and 200 then
    raise exception 'Program is invalid.' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_payload->'location_ids','[]'::jsonb)) <> 'array' then raise exception 'Program locations are invalid.' using errcode = '22023'; end if;
end;
$$;

create or replace function public.provider_list_programs(p_provider_id uuid)
returns setof public.programs language sql stable security definer set search_path = '' as $$
  select p.* from public.programs p where p.provider_id = p_provider_id and public.location_is_member(p_provider_id) order by p.updated_at desc, p.id;
$$;

create or replace function public.provider_create_program(p_provider_id uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_location uuid;
begin
  if not public.location_is_member(p_provider_id) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  perform public.program_validate_payload(p_payload);
  if not exists (select 1 from public.activity_categories c where c.id = (p_payload->>'activity_category_id')::uuid and c.status = 'active') then raise exception 'Active Activity Category required.' using errcode = '22023'; end if;
  insert into public.programs (provider_id, activity_category_id, slug, title_en, title_zh, short_description_en, short_description_zh, description_en, description_zh, skill_level, age_min, age_max, media)
  values (p_provider_id, (p_payload->>'activity_category_id')::uuid, pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), pg_catalog.btrim(p_payload->>'title_en'), pg_catalog.btrim(p_payload->>'title_zh'), nullif(p_payload->>'short_description_en',''), nullif(p_payload->>'short_description_zh',''), nullif(p_payload->>'description_en',''), nullif(p_payload->>'description_zh',''), nullif(p_payload->>'skill_level',''), nullif(p_payload->>'age_min','')::smallint, nullif(p_payload->>'age_max','')::smallint, coalesce(p_payload->'media','[]'::jsonb)) returning id into v_id;
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop
    if not exists (select 1 from public.locations l where l.id = v_location and l.provider_id = p_provider_id) then raise exception 'Location must belong to the Provider.' using errcode = '22023'; end if;
    insert into public.program_locations(program_id, location_id) values (v_id, v_location);
  end loop;
  return v_id;
exception when others then
  if sqlstate in ('22023','22P02','22003') then raise exception 'Program is invalid.' using errcode = '22023'; end if;
  raise;
end; $$;

create or replace function public.provider_update_program(p_program_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid; v_location uuid;
begin
  select provider_id into v_provider from public.programs where id = p_program_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  if not exists (select 1 from public.programs where id = p_program_id and updated_at = p_expected_updated_at) then raise exception 'Program changed.' using errcode = '40001'; end if;
  perform public.program_validate_payload(p_payload);
  if not exists (select 1 from public.activity_categories c where c.id = (p_payload->>'activity_category_id')::uuid and c.status = 'active') then raise exception 'Active Activity Category required.' using errcode = '22023'; end if;
  update public.programs set activity_category_id = (p_payload->>'activity_category_id')::uuid, slug = lower(btrim(p_payload->>'slug')), title_en = btrim(p_payload->>'title_en'), title_zh = btrim(p_payload->>'title_zh'), short_description_en = nullif(p_payload->>'short_description_en',''), short_description_zh = nullif(p_payload->>'short_description_zh',''), description_en = nullif(p_payload->>'description_en',''), description_zh = nullif(p_payload->>'description_zh',''), skill_level = nullif(p_payload->>'skill_level',''), age_min = nullif(p_payload->>'age_min','')::smallint, age_max = nullif(p_payload->>'age_max','')::smallint, media = coalesce(p_payload->'media','[]'::jsonb) where id = p_program_id;
  delete from public.program_locations where program_id = p_program_id;
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop
    if not exists (select 1 from public.locations l where l.id = v_location and l.provider_id = v_provider) then raise exception 'Location must belong to the Provider.' using errcode = '22023'; end if;
    insert into public.program_locations(program_id, location_id) values (p_program_id, v_location);
  end loop;
exception when others then
  if sqlstate in ('22023','22P02','22003') then raise exception 'Program is invalid.' using errcode = '22023'; end if;
  raise;
end; $$;

create or replace function public.provider_set_program_status(p_program_id uuid, p_status public.program_status, p_expected_updated_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid;
begin
  select provider_id into v_provider from public.programs where id = p_program_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  if not exists (select 1 from public.programs where id = p_program_id and updated_at = p_expected_updated_at) then raise exception 'Program changed.' using errcode = '40001'; end if;
  if p_status = 'published' and not exists (select 1 from public.programs p join public.providers pr on pr.id = p.provider_id join public.activity_categories c on c.id = p.activity_category_id where p.id = p_program_id and pr.status = 'active' and c.status = 'active') then raise exception 'Program cannot be published.' using errcode = '22023'; end if;
  update public.programs set status = p_status where id = p_program_id;
end; $$;

create or replace function public.public_list_programs(p_provider_id uuid)
returns setof public.programs language sql stable security definer set search_path = '' as $$
  select p.* from public.programs p join public.providers pr on pr.id = p.provider_id join public.activity_categories c on c.id = p.activity_category_id where p.provider_id = p_provider_id and p.status = 'published' and pr.status = 'active' and c.status = 'active' order by p.updated_at desc, p.id;
$$;

revoke all on function public.program_validate_payload(jsonb), public.provider_list_programs(uuid), public.provider_create_program(uuid,jsonb), public.provider_update_program(uuid,jsonb,timestamptz), public.provider_set_program_status(uuid,public.program_status,timestamptz), public.public_list_programs(uuid) from public, anon, authenticated;
grant execute on function public.provider_list_programs(uuid), public.provider_create_program(uuid,jsonb), public.provider_update_program(uuid,jsonb,timestamptz), public.provider_set_program_status(uuid,public.program_status,timestamptz) to authenticated;
grant execute on function public.public_list_programs(uuid) to anon, authenticated;
