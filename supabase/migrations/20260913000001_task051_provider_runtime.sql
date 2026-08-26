-- TASK-051: bounded Provider aggregate reads remove Occurrence/Inventory fan-out.
create or replace function public.provider_list_occurrences_for_provider(
  p_provider_id uuid, p_from timestamptz, p_to timestamptz
) returns table (
  id uuid, session_id uuid, location_id uuid, starts_at timestamptz,
  ends_at timestamptz, timezone text, status public.occurrence_status,
  provenance public.occurrence_provenance, generation_key text,
  cancellation_reason text, created_at timestamptz, updated_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_from is null or p_to is null or p_to <= p_from
     or p_to - p_from > interval '1096 days' then
    raise exception 'Occurrence window is invalid.' using errcode = '22023';
  end if;
  return query select o.id, o.session_id, o.location_id, o.starts_at, o.ends_at,
    o.timezone, o.status, o.provenance, o.generation_key,
    o.cancellation_reason, o.created_at, o.updated_at
    from public.occurrences o join public.sessions s on s.id = o.session_id
    join public.programs p on p.id = s.program_id
    where p.provider_id = p_provider_id and public.location_is_member(p_provider_id)
      and o.starts_at >= p_from and o.starts_at < p_to
    order by o.starts_at, o.id;
end; $$;

create or replace function public.provider_list_inventory_for_provider(
  p_provider_id uuid, p_from timestamptz, p_to timestamptz
) returns table (
  id uuid, occurrence_id uuid, capacity integer, held_count integer,
  reserved_count integer, confirmed_count integer, created_at timestamptz,
  updated_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_from is null or p_to is null or p_to <= p_from
     or p_to - p_from > interval '1096 days' then
    raise exception 'Inventory window is invalid.' using errcode = '22023';
  end if;
  return query select i.id, i.occurrence_id, i.capacity, i.held_count,
    i.reserved_count, i.confirmed_count, i.created_at, i.updated_at
    from public.occurrence_inventory i join public.occurrences o on o.id = i.occurrence_id
    join public.sessions s on s.id = o.session_id join public.programs p on p.id = s.program_id
    where p.provider_id = p_provider_id and public.location_is_member(p_provider_id)
      and o.starts_at >= p_from and o.starts_at < p_to
    order by i.id;
end; $$;

revoke all on function public.provider_list_occurrences_for_provider(uuid, timestamptz, timestamptz),
  public.provider_list_inventory_for_provider(uuid, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.provider_list_occurrences_for_provider(uuid, timestamptz, timestamptz),
  public.provider_list_inventory_for_provider(uuid, timestamptz, timestamptz)
  to authenticated;
