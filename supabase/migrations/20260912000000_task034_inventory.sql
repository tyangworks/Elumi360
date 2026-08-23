-- TASK-034 Inventory & Capacity Foundation
-- TODO-BUSINESS-RULE: held/reserved/confirmed counts are durable internal
-- counters only; reservation ownership and booking transitions belong to a
-- later task and are intentionally not modeled here.

create table public.occurrence_inventory (
  id uuid primary key default gen_random_uuid(),
  occurrence_id uuid not null unique references public.occurrences(id) on delete cascade,
  capacity integer not null default 0,
  held_count integer not null default 0,
  reserved_count integer not null default 0,
  confirmed_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint occurrence_inventory_capacity_nonnegative check (capacity >= 0),
  constraint occurrence_inventory_held_nonnegative check (held_count >= 0),
  constraint occurrence_inventory_reserved_nonnegative check (reserved_count >= 0),
  constraint occurrence_inventory_confirmed_nonnegative check (confirmed_count >= 0),
  constraint occurrence_inventory_counts_within_capacity check (
    held_count + reserved_count + confirmed_count <= capacity
  )
);

create index occurrence_inventory_occurrence_idx
  on public.occurrence_inventory (occurrence_id);

create function public.set_occurrence_inventory_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end; $$;
create trigger occurrence_inventory_set_updated_at
before update on public.occurrence_inventory
for each row execute function public.set_occurrence_inventory_updated_at();

alter table public.occurrence_inventory enable row level security;

create policy occurrence_inventory_member_read on public.occurrence_inventory
for select to authenticated using (
  exists (
    select 1
    from public.occurrences o
    join public.sessions s on s.id = o.session_id
    join public.programs p on p.id = s.program_id
    where o.id = occurrence_inventory.occurrence_id
      and (public.location_is_member(p.provider_id)
        or public.has_platform_role('admin'::public.platform_role))
  )
);

create function public.inventory_validate_payload(p_payload jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  v_capacity integer;
  v_held integer;
  v_reserved integer;
  v_confirmed integer;
begin
  if (p_payload->>'capacity') is null then
    raise exception 'Inventory capacity is required.' using errcode = '22023';
  end if;
  v_capacity := (p_payload->>'capacity')::integer;
  v_held := coalesce((p_payload->>'held_count')::integer, 0);
  v_reserved := coalesce((p_payload->>'reserved_count')::integer, 0);
  v_confirmed := coalesce((p_payload->>'confirmed_count')::integer, 0);
  if v_capacity < 0 or v_held < 0 or v_reserved < 0 or v_confirmed < 0
    or v_held + v_reserved + v_confirmed > v_capacity then
    raise exception 'Inventory counts are invalid.' using errcode = '22023';
  end if;
end; $$;

create or replace function public.provider_list_inventory(p_occurrence_id uuid)
returns setof public.occurrence_inventory language sql stable security definer
set search_path = '' as $$
  select i.*
  from public.occurrence_inventory i
  join public.occurrences o on o.id = i.occurrence_id
  join public.sessions s on s.id = o.session_id
  join public.programs p on p.id = s.program_id
  where i.occurrence_id = p_occurrence_id
    and public.location_is_member(p.provider_id)
  order by i.id;
$$;

create or replace function public.provider_create_inventory(
  p_occurrence_id uuid,
  p_payload jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_provider uuid;
begin
  select p.provider_id into v_provider
  from public.occurrences o
  join public.sessions s on s.id = o.session_id
  join public.programs p on p.id = s.program_id
  where o.id = p_occurrence_id;
  if v_provider is null or not public.location_is_member(v_provider) then
    raise exception 'Provider membership required.' using errcode = '42501';
  end if;
  perform public.inventory_validate_payload(p_payload);
  insert into public.occurrence_inventory(
    occurrence_id, capacity, held_count, reserved_count, confirmed_count
  ) values (
    p_occurrence_id,
    (p_payload->>'capacity')::integer,
    coalesce((p_payload->>'held_count')::integer, 0),
    coalesce((p_payload->>'reserved_count')::integer, 0),
    coalesce((p_payload->>'confirmed_count')::integer, 0)
  ) returning id into v_id;
  return v_id;
exception when others then
  if sqlstate in ('22023', '22P02', '23503', '23505') then
    raise exception 'Inventory is invalid.' using errcode = '22023';
  end if;
  raise;
end; $$;

create or replace function public.provider_update_inventory(
  p_inventory_id uuid,
  p_payload jsonb,
  p_expected_updated_at timestamptz
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_provider uuid;
begin
  select p.provider_id into v_provider
  from public.occurrence_inventory i
  join public.occurrences o on o.id = i.occurrence_id
  join public.sessions s on s.id = o.session_id
  join public.programs p on p.id = s.program_id
  where i.id = p_inventory_id
  for update;
  if v_provider is null or not public.location_is_member(v_provider) then
    raise exception 'Provider membership required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.occurrence_inventory
    where id = p_inventory_id and updated_at = p_expected_updated_at
  ) then
    raise exception 'Inventory changed.' using errcode = '40001';
  end if;
  perform public.inventory_validate_payload(p_payload);
  update public.occurrence_inventory
  set capacity = (p_payload->>'capacity')::integer,
      held_count = coalesce((p_payload->>'held_count')::integer, 0),
      reserved_count = coalesce((p_payload->>'reserved_count')::integer, 0),
      confirmed_count = coalesce((p_payload->>'confirmed_count')::integer, 0)
  where id = p_inventory_id;
exception when others then
  if sqlstate in ('22023', '22P02', '23503', '23505') then
    raise exception 'Inventory is invalid.' using errcode = '22023';
  end if;
  raise;
end; $$;

create or replace function public.admin_list_inventory(p_provider_id uuid)
returns setof public.occurrence_inventory language sql stable security definer
set search_path = '' as $$
  select i.*
  from public.occurrence_inventory i
  join public.occurrences o on o.id = i.occurrence_id
  join public.sessions s on s.id = o.session_id
  join public.programs p on p.id = s.program_id
  where p.provider_id = p_provider_id
    and public.has_platform_role('admin'::public.platform_role)
  order by i.updated_at desc, i.id;
$$;

create function public.public_list_occurrence_inventory(p_provider_id uuid)
returns table (
  occurrence_id uuid,
  session_id uuid,
  location_id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text,
  status public.occurrence_status,
  capacity integer,
  remaining_capacity integer
) language sql stable security definer set search_path = '' as $$
  select o.id, o.session_id, o.location_id, o.starts_at, o.ends_at,
    o.timezone, o.status, i.capacity,
    i.capacity - i.held_count - i.reserved_count - i.confirmed_count
  from public.occurrence_inventory i
  join public.occurrences o on o.id = i.occurrence_id
  join public.sessions s on s.id = o.session_id
  join public.programs p on p.id = s.program_id
  join public.providers pr on pr.id = p.provider_id
  join public.activity_categories c on c.id = p.activity_category_id
  where p.provider_id = p_provider_id
    and o.status in ('scheduled', 'completed')
    and s.status = 'published'
    and p.status = 'published'
    and pr.status = 'active'
    and c.status = 'active'
    and (o.location_id is null or exists (
      select 1 from public.locations l
      where l.id = o.location_id and l.status = 'active'
    ))
  order by o.starts_at, o.id;
$$;

alter table public.admin_audit_events drop constraint if exists admin_audit_events_target_check;
alter table public.admin_audit_events add constraint admin_audit_events_target_check check (
  target_type in ('provider','location','program','session','occurrence','inventory',
    'import_batch','import_record','claim','membership')
);

create function public.audit_inventory_material_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_summary jsonb;
begin
  if current_user not in ('authenticated', 'postgres') then return new; end if;
  v_summary := pg_catalog.jsonb_build_object(
    'capacity', new.capacity,
    'held_count', new.held_count,
    'reserved_count', new.reserved_count,
    'confirmed_count', new.confirmed_count
  );
  insert into public.admin_audit_events(
    actor_profile_id, action, target_type, target_id, summary
  ) values (
    (select auth.uid()),
    case when tg_op = 'INSERT' then 'create' else 'update' end,
    'inventory', new.id, v_summary
  );
  return new;
end; $$;

create trigger occurrence_inventory_admin_audit
after insert or update on public.occurrence_inventory
for each row execute function public.audit_inventory_material_change();

create function public.record_inventory_audit_event(
  p_provider_id uuid,
  p_target_id uuid,
  p_outcome text,
  p_reason text default 'inventory_mutation_failed',
  p_correlation_id text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_target_provider uuid;
  v_target_id uuid := nullif(p_target_id, '00000000-0000-0000-0000-000000000000'::uuid);
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if p_outcome not in ('invalid', 'failed', 'rejected') then
    raise exception 'Inventory audit payload is invalid.' using errcode = '22023';
  end if;
  if p_provider_id is null or not public.location_is_member(p_provider_id) then
    raise exception 'Provider membership required.' using errcode = '42501';
  end if;
  if v_target_id is not null then
    select p.provider_id into v_target_provider
    from public.occurrence_inventory i
    join public.occurrences o on o.id = i.occurrence_id
    join public.sessions s on s.id = o.session_id
    join public.programs p on p.id = s.program_id
    where i.id = v_target_id;
    if v_target_provider is null or v_target_provider <> p_provider_id then
      raise exception 'Inventory audit target is invalid.' using errcode = '42501';
    end if;
  end if;
  insert into public.admin_audit_events(
    actor_profile_id, action, target_type, target_id, outcome,
    correlation_id, summary
  ) values (
    (select auth.uid()), 'update', 'inventory', v_target_id, p_outcome,
    coalesce(nullif(pg_catalog.btrim(p_correlation_id), ''), pg_catalog.txid_current()::text),
    pg_catalog.jsonb_build_object(
      'reason', pg_catalog.left(coalesce(p_reason, 'inventory_mutation_failed'), 80)
    )
  ) returning id into v_id;
  return v_id;
end; $$;

revoke all on public.occurrence_inventory from public, anon, authenticated;
grant select on public.occurrence_inventory to authenticated;
revoke all on function public.inventory_validate_payload(jsonb),
  public.provider_list_inventory(uuid), public.provider_create_inventory(uuid, jsonb),
  public.provider_update_inventory(uuid, jsonb, timestamptz),
  public.admin_list_inventory(uuid), public.public_list_occurrence_inventory(uuid),
  public.record_inventory_audit_event(uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.provider_list_inventory(uuid),
  public.provider_create_inventory(uuid, jsonb),
  public.provider_update_inventory(uuid, jsonb, timestamptz),
  public.record_inventory_audit_event(uuid, uuid, text, text, text)
  to authenticated;
grant execute on function public.admin_list_inventory(uuid) to authenticated;
grant execute on function public.public_list_occurrence_inventory(uuid)
  to anon, authenticated;
