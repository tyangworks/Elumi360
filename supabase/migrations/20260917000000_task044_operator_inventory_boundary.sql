-- TASK-044: provider operators may set capacity only. Lifecycle counters are
-- system-owned until a later enrollment/booking domain exists.

create or replace function public.inventory_validate_payload(p_payload jsonb)
returns void language plpgsql set search_path = '' as $$
declare v_capacity integer;
begin
  if (p_payload->>'capacity') is null then
    raise exception 'Inventory capacity is required.' using errcode = '22023';
  end if;
  if p_payload ? 'held_count' or p_payload ? 'reserved_count' or p_payload ? 'confirmed_count' then
    raise exception 'Inventory counters are system-owned.' using errcode = '42501';
  end if;
  v_capacity := (p_payload->>'capacity')::integer;
  if v_capacity < 0 then
    raise exception 'Inventory capacity is invalid.' using errcode = '22023';
  end if;
exception when others then
  if sqlstate in ('22P02','22003') then
    raise exception 'Inventory capacity is invalid.' using errcode = '22023';
  end if;
  raise;
end; $$;

create or replace function public.provider_create_inventory(
  p_occurrence_id uuid,
  p_payload jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_provider uuid;
begin
  select p.provider_id into v_provider
  from public.occurrences o join public.sessions s on s.id = o.session_id join public.programs p on p.id = s.program_id
  where o.id = p_occurrence_id;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  perform public.inventory_validate_payload(p_payload);
  insert into public.occurrence_inventory(occurrence_id, capacity) values (p_occurrence_id, (p_payload->>'capacity')::integer) returning id into v_id;
  return v_id;
exception when others then
  if sqlstate in ('22023','22P02','22003','23503','23505') then raise exception 'Inventory is invalid.' using errcode = '22023'; end if;
  raise;
end; $$;

create or replace function public.provider_update_inventory(
  p_inventory_id uuid,
  p_payload jsonb,
  p_expected_updated_at timestamptz
) returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid;
begin
  select p.provider_id into v_provider
  from public.occurrence_inventory i join public.occurrences o on o.id = i.occurrence_id join public.sessions s on s.id = o.session_id join public.programs p on p.id = s.program_id
  where i.id = p_inventory_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  if not exists (select 1 from public.occurrence_inventory where id = p_inventory_id and updated_at = p_expected_updated_at) then raise exception 'Inventory changed.' using errcode = '40001'; end if;
  perform public.inventory_validate_payload(p_payload);
  update public.occurrence_inventory set capacity = (p_payload->>'capacity')::integer where id = p_inventory_id;
exception when others then
  if sqlstate in ('22023','22P02','22003','23503','23505') then raise exception 'Inventory is invalid.' using errcode = '22023'; end if;
  raise;
end; $$;
