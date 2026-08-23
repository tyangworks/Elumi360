create type public.location_status as enum ('active', 'inactive');

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  name text not null,
  address_line1 text,
  address_line2 text,
  city text,
  region text,
  postal_code text,
  country text,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  status public.location_status not null default 'active',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint locations_name_check check (
    pg_catalog.char_length(name) between 1 and 200
    and name = pg_catalog.btrim(name)
  ),
  constraint locations_address_line1_check check (
    address_line1 is null or (
      pg_catalog.char_length(address_line1) between 1 and 200
      and address_line1 = pg_catalog.btrim(address_line1)
    )
  ),
  constraint locations_address_line2_check check (
    address_line2 is null or (
      pg_catalog.char_length(address_line2) between 1 and 200
      and address_line2 = pg_catalog.btrim(address_line2)
    )
  ),
  constraint locations_city_check check (
    city is null or (
      pg_catalog.char_length(city) between 1 and 120
      and city = pg_catalog.btrim(city)
    )
  ),
  constraint locations_region_check check (
    region is null or (
      pg_catalog.char_length(region) between 1 and 120
      and region = pg_catalog.btrim(region)
    )
  ),
  constraint locations_postal_code_check check (
    postal_code is null or (
      pg_catalog.char_length(postal_code) between 1 and 40
      and postal_code = pg_catalog.btrim(postal_code)
    )
  ),
  constraint locations_country_check check (
    country is null or (
      pg_catalog.char_length(country) between 1 and 120
      and country = pg_catalog.btrim(country)
    )
  ),
  constraint locations_sort_order_check check (sort_order between 0 and 100000),
  constraint locations_default_active_check check (not is_default or status = 'active')
);

create unique index locations_one_active_default
on public.locations (provider_id)
where is_default and status = 'active';

create index locations_provider_sort
on public.locations (provider_id, status, is_default desc, sort_order, name, id);

create function public.set_locations_updated_at()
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

create trigger locations_updated_at
before update on public.locations
for each row execute function public.set_locations_updated_at();

revoke all on table public.locations from public, anon, authenticated;
grant select on table public.locations to anon, authenticated;

alter table public.locations enable row level security;

create policy locations_public_active_read
on public.locations
for select
to anon, authenticated
using (
  status = 'active'
  and exists (
    select 1 from public.providers p
    where p.id = provider_id and p.status = 'active'
  )
);

create policy locations_member_read
on public.locations
for select
to authenticated
using (
  exists (
    select 1 from public.provider_memberships m
    where m.provider_id = locations.provider_id
      and m.profile_id = (select auth.uid())
      and m.status = 'active'::public.provider_membership_status
  )
  or public.has_platform_role('admin'::public.platform_role)
);

create or replace function public.location_validate_payload(p_payload jsonb)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_name text := pg_catalog.btrim(coalesce(p_payload->>'name', ''));
  v_sort text := coalesce(p_payload->>'sort_order', '0');
begin
  if pg_catalog.char_length(v_name) not between 1 and 200
     or v_name <> coalesce(p_payload->>'name', '')
     or v_sort !~ '^[0-9]+$'
     or v_sort::integer not between 0 and 100000 then
    raise exception using errcode = '22023', message = 'Location is invalid.';
  end if;
  for v_name in select key from jsonb_each_text(p_payload)
  loop
    if v_name in ('name', 'address_line1', 'address_line2', 'city', 'region', 'postal_code', 'country')
       and pg_catalog.char_length(p_payload->>v_name) > (case when v_name = 'name' then 200 when v_name like 'address_%' then 200 when v_name = 'postal_code' then 40 else 120 end) then
      raise exception using errcode = '22023', message = 'Location is invalid.';
    end if;
  end loop;
end;
$$;

create or replace function public.location_is_member(p_provider_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.provider_memberships
    where provider_id = p_provider_id
      and profile_id = (select auth.uid())
      and status = 'active'::public.provider_membership_status
  );
$$;

create or replace function public.provider_list_locations(p_provider_id uuid)
returns setof public.locations
language sql
stable
security definer
set search_path = ''
as $$
  select l.*
  from public.locations l
  where l.provider_id = p_provider_id
    and public.location_is_member(p_provider_id)
  order by l.is_default desc, l.sort_order, pg_catalog.lower(l.name), l.id;
$$;

create or replace function public.provider_create_location(p_provider_id uuid, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_default boolean := coalesce(lower(p_payload->>'is_default') in ('true', '1', 'yes'), false);
  v_sort integer := coalesce(nullif(p_payload->>'sort_order', '')::integer, 0);
begin
  if not public.location_is_member(p_provider_id) then
    raise exception using errcode = '42501', message = 'Provider membership required.';
  end if;
  perform id from public.providers where id = p_provider_id for update;
  perform public.location_validate_payload(p_payload);
  if v_default or not exists (select 1 from public.locations where provider_id = p_provider_id and status = 'active' and is_default) then
    update public.locations set is_default = false where provider_id = p_provider_id and is_default;
    v_default := true;
  end if;
  insert into public.locations (provider_id, name, address_line1, address_line2, city, region, postal_code, country, is_default, sort_order)
  values (p_provider_id, pg_catalog.btrim(p_payload->>'name'), nullif(pg_catalog.btrim(p_payload->>'address_line1'), ''), nullif(pg_catalog.btrim(p_payload->>'address_line2'), ''), nullif(pg_catalog.btrim(p_payload->>'city'), ''), nullif(pg_catalog.btrim(p_payload->>'region'), ''), nullif(pg_catalog.btrim(p_payload->>'postal_code'), ''), nullif(pg_catalog.btrim(p_payload->>'country'), ''), v_default, v_sort)
  returning id into v_id;
  return v_id;
exception when others then
  if sqlstate in ('22023', '22P02', '22003') then
    raise exception using errcode = '22023', message = 'Location is invalid.';
  end if;
  raise;
end;
$$;

create or replace function public.provider_update_location(p_location_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_location public.locations;
  v_id uuid;
  v_default boolean;
begin
  if p_expected_updated_at is null then raise exception using errcode = '22023', message = 'A current Location version is required.'; end if;
  select * into v_location from public.locations where id = p_location_id for update;
  if not found or not public.location_is_member(v_location.provider_id) then raise exception using errcode = '42501', message = 'Provider membership required.'; end if;
  perform id from public.providers where id = v_location.provider_id for update;
  perform public.location_validate_payload(jsonb_build_object(
    'name', coalesce(p_payload->>'name', v_location.name),
    'address_line1', coalesce(p_payload->>'address_line1', v_location.address_line1),
    'address_line2', coalesce(p_payload->>'address_line2', v_location.address_line2),
    'city', coalesce(p_payload->>'city', v_location.city),
    'region', coalesce(p_payload->>'region', v_location.region),
    'postal_code', coalesce(p_payload->>'postal_code', v_location.postal_code),
    'country', coalesce(p_payload->>'country', v_location.country),
    'sort_order', coalesce(p_payload->>'sort_order', v_location.sort_order::text)
  ));
  v_default := case when p_payload ? 'is_default' then lower(p_payload->>'is_default') in ('true', '1', 'yes') else v_location.is_default end;
  if v_default then update public.locations set is_default = false where provider_id = v_location.provider_id and id <> p_location_id and is_default; end if;
  update public.locations set
    name = case when p_payload ? 'name' then pg_catalog.btrim(p_payload->>'name') else name end,
    address_line1 = case when p_payload ? 'address_line1' then nullif(pg_catalog.btrim(p_payload->>'address_line1'), '') else address_line1 end,
    address_line2 = case when p_payload ? 'address_line2' then nullif(pg_catalog.btrim(p_payload->>'address_line2'), '') else address_line2 end,
    city = case when p_payload ? 'city' then nullif(pg_catalog.btrim(p_payload->>'city'), '') else city end,
    region = case when p_payload ? 'region' then nullif(pg_catalog.btrim(p_payload->>'region'), '') else region end,
    postal_code = case when p_payload ? 'postal_code' then nullif(pg_catalog.btrim(p_payload->>'postal_code'), '') else postal_code end,
    country = case when p_payload ? 'country' then nullif(pg_catalog.btrim(p_payload->>'country'), '') else country end,
    is_default = v_default,
    sort_order = case when p_payload ? 'sort_order' then (p_payload->>'sort_order')::integer else sort_order end
  where id = p_location_id and updated_at = p_expected_updated_at
  returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Location changed or is unavailable.'; end if;
  return v_id;
exception when unique_violation then
  raise exception using errcode = '40001', message = 'Location default changed concurrently.';
when others then
  if sqlstate in ('22023', '22P02', '22003') then raise exception using errcode = '22023', message = 'Location is invalid.'; end if;
  raise;
end;
$$;

create or replace function public.provider_set_location_status(p_location_id uuid, p_status public.location_status, p_expected_updated_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_location public.locations;
  v_id uuid;
begin
  if p_expected_updated_at is null then raise exception using errcode = '22023', message = 'A current Location version is required.'; end if;
  select * into v_location from public.locations where id = p_location_id for update;
  if not found or not public.location_is_member(v_location.provider_id) then raise exception using errcode = '42501', message = 'Provider membership required.'; end if;
  perform id from public.providers where id = v_location.provider_id for update;
  update public.locations set status = p_status, is_default = case when p_status = 'inactive' then false else is_default end where id = p_location_id and updated_at = p_expected_updated_at returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Location changed or is unavailable.'; end if;
  if p_status = 'inactive' and v_location.is_default then
    update public.locations set is_default = true where id = (select id from public.locations where provider_id = v_location.provider_id and status = 'active' order by sort_order, pg_catalog.lower(name), id limit 1);
  elsif p_status = 'active' and not exists (select 1 from public.locations where provider_id = v_location.provider_id and status = 'active' and is_default) then
    update public.locations set is_default = true where id = p_location_id;
  end if;
  return v_id;
end;
$$;

create or replace function public.admin_list_locations(p_provider_id uuid)
returns setof public.locations
language sql
stable
security definer
set search_path = ''
as $$
  select l.* from public.locations l
  where l.provider_id = p_provider_id and public.has_platform_role('admin'::public.platform_role)
  order by l.is_default desc, l.sort_order, pg_catalog.lower(l.name), l.id;
$$;

create or replace function public.admin_set_location_status(
  p_location_id uuid,
  p_status public.location_status,
  p_expected_updated_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_location public.locations;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception 'Admin authorization required.' using errcode = '42501';
  end if;
  select * into v_location from public.locations where id = p_location_id for update;
  if not found then raise exception 'location_not_found' using errcode = 'P0002'; end if;
  perform id from public.providers where id = v_location.provider_id for update;
  if v_location.updated_at <> p_expected_updated_at then
    raise exception 'location_conflict' using errcode = '40001';
  end if;
  if v_location.status = p_status then return v_location.id::text; end if;
  update public.locations set status = p_status, is_default = case when p_status = 'inactive' then false else is_default end
    where id = p_location_id;
  if p_status = 'inactive' and v_location.is_default then
    update public.locations set is_default = true
      where id = (select id from public.locations where provider_id = v_location.provider_id and status = 'active' and id <> p_location_id order by sort_order, name, id limit 1);
  elsif p_status = 'active' and not exists (select 1 from public.locations where provider_id = v_location.provider_id and status = 'active' and is_default) then
    update public.locations set is_default = true where id = p_location_id;
  end if;
  return p_location_id::text;
end;
$$;

create or replace function public.public_list_locations(p_provider_id uuid)
returns setof public.locations
language sql
stable
security definer
set search_path = ''
as $$
  select l.* from public.locations l
  join public.providers p on p.id = l.provider_id
  where l.provider_id = p_provider_id and l.status = 'active' and p.status = 'active'
  order by l.is_default desc, l.sort_order, pg_catalog.lower(l.name), l.id;
$$;

revoke all on function public.location_validate_payload(jsonb), public.location_is_member(uuid), public.provider_list_locations(uuid), public.provider_create_location(uuid,jsonb), public.provider_update_location(uuid,jsonb,timestamptz), public.provider_set_location_status(uuid,public.location_status,timestamptz), public.admin_list_locations(uuid), public.public_list_locations(uuid) from public, anon, authenticated;
grant execute on function public.provider_list_locations(uuid), public.provider_create_location(uuid,jsonb), public.provider_update_location(uuid,jsonb,timestamptz), public.provider_set_location_status(uuid,public.location_status,timestamptz) to authenticated;
grant execute on function public.admin_list_locations(uuid) to authenticated;
revoke all on function public.admin_set_location_status(uuid, public.location_status, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_set_location_status(uuid, public.location_status, timestamptz) to authenticated;
grant execute on function public.public_list_locations(uuid) to anon, authenticated;
