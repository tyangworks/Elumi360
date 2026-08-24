create or replace function public.admin_find_provider_by_slug(p_slug text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Admin authorization required.';
  end if;
  select id into v_id
  from public.providers
  where slug = pg_catalog.lower(pg_catalog.btrim(p_slug));
  return v_id;
end;
$$;

create or replace function public.admin_upsert_provider_locations(
  p_provider_id uuid,
  p_locations jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_location_id uuid;
  v_name text;
  v_status public.location_status;
  v_is_default boolean;
  v_sort_order integer;
  v_count integer := 0;
  v_default_id uuid;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Admin authorization required.';
  end if;
  if not exists (select 1 from public.providers where id = p_provider_id) then
    raise exception using errcode = 'P0002', message = 'Provider not found.';
  end if;
  if p_locations is null or pg_catalog.jsonb_typeof(p_locations) <> 'array' then
    raise exception using errcode = '22023', message = 'Locations must be an array.';
  end if;
  if pg_catalog.jsonb_array_length(p_locations) > 100 then
    raise exception using errcode = '22023', message = 'Too many locations.';
  end if;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_locations)
  loop
    if pg_catalog.jsonb_typeof(v_item) <> 'object' then
      raise exception using errcode = '22023', message = 'Location is invalid.';
    end if;
    v_name := nullif(pg_catalog.btrim(v_item->>'name'), '');
    if v_name is null or pg_catalog.char_length(v_name) > 200 then
      raise exception using errcode = '22023', message = 'Location name is invalid.';
    end if;
    if coalesce(v_item->>'status', 'active') not in ('active', 'inactive') then
      raise exception using errcode = '22023', message = 'Location status is invalid.';
    end if;
    if (v_item ? 'sort_order') and (v_item->>'sort_order') !~ '^[0-9]+$' then
      raise exception using errcode = '22023', message = 'Location sort order is invalid.';
    end if;
    v_sort_order := coalesce(nullif(v_item->>'sort_order', '')::integer, 0);
    if v_sort_order > 100000 then
      raise exception using errcode = '22023', message = 'Location sort order is invalid.';
    end if;
    v_status := coalesce((v_item->>'status')::public.location_status, 'active');
    v_is_default := coalesce((v_item->>'is_default')::boolean, false) and v_status = 'active';
    v_location_id := null;
    if (v_item->>'id') ~* '^[0-9a-f-]{36}$' then
      v_location_id := (v_item->>'id')::uuid;
      if not exists (select 1 from public.locations where id = v_location_id and provider_id = p_provider_id) then
        v_location_id := null;
      end if;
    end if;
    if v_location_id is null then
      select id into v_location_id
      from public.locations
      where provider_id = p_provider_id
        and name = v_name
        and coalesce(address_line1, '') = coalesce(nullif(pg_catalog.btrim(v_item->>'address_line1'), ''), '')
        and coalesce(city, '') = coalesce(nullif(pg_catalog.btrim(v_item->>'city'), ''), '')
      order by id
      limit 1;
    end if;
    if v_location_id is null then
      insert into public.locations (provider_id, name, address_line1, address_line2, city, region, postal_code, country, is_default, sort_order, status)
      values (p_provider_id, v_name, nullif(pg_catalog.btrim(v_item->>'address_line1'), ''), nullif(pg_catalog.btrim(v_item->>'address_line2'), ''), nullif(pg_catalog.btrim(v_item->>'city'), ''), nullif(pg_catalog.btrim(v_item->>'region'), ''), nullif(pg_catalog.btrim(v_item->>'postal_code'), ''), nullif(pg_catalog.btrim(v_item->>'country'), ''), false, v_sort_order, v_status)
      returning id into v_location_id;
    else
      update public.locations set name = v_name, address_line1 = nullif(pg_catalog.btrim(v_item->>'address_line1'), ''), address_line2 = nullif(pg_catalog.btrim(v_item->>'address_line2'), ''), city = nullif(pg_catalog.btrim(v_item->>'city'), ''), region = nullif(pg_catalog.btrim(v_item->>'region'), ''), postal_code = nullif(pg_catalog.btrim(v_item->>'postal_code'), ''), country = nullif(pg_catalog.btrim(v_item->>'country'), ''), is_default = false, sort_order = v_sort_order, status = v_status where id = v_location_id;
    end if;
    if v_is_default and v_default_id is null then v_default_id := v_location_id; end if;
    v_count := v_count + 1;
  end loop;
  if v_default_id is not null then
    update public.locations set is_default = false where provider_id = p_provider_id;
    update public.locations set is_default = true where id = v_default_id;
  end if;
  return v_count;
end;
$$;

revoke all on function public.admin_find_provider_by_slug(text), public.admin_upsert_provider_locations(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.admin_find_provider_by_slug(text), public.admin_upsert_provider_locations(uuid, jsonb) to authenticated;
