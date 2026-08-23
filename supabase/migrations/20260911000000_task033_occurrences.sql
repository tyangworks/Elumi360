create type public.occurrence_status as enum ('scheduled', 'cancelled', 'completed');
create type public.occurrence_provenance as enum ('manual', 'generated', 'exceptional');

create table public.occurrences (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  location_id uuid,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null,
  status public.occurrence_status not null default 'scheduled',
  provenance public.occurrence_provenance not null default 'manual',
  generation_key text,
  cancellation_reason text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint occurrences_time_check check (ends_at > starts_at),
  constraint occurrences_timezone_check check (pg_catalog.char_length(pg_catalog.btrim(timezone)) between 1 and 64),
  constraint occurrences_generation_key_check check (generation_key is null or pg_catalog.char_length(pg_catalog.btrim(generation_key)) between 1 and 160),
  constraint occurrences_cancel_reason_check check (cancellation_reason is null or (pg_catalog.char_length(pg_catalog.btrim(cancellation_reason)) between 1 and 240 and status = 'cancelled')),
  constraint occurrences_session_location_fk foreign key (session_id, location_id) references public.session_locations(session_id, location_id)
);

create unique index occurrences_generation_unique on public.occurrences(session_id, generation_key) where generation_key is not null;
create index occurrences_session_time_idx on public.occurrences(session_id, starts_at, id);
create index occurrences_public_idx on public.occurrences(status, starts_at, id);

create function public.set_occurrences_updated_at() returns trigger language plpgsql security definer set search_path = '' as $$ begin new.updated_at = pg_catalog.now(); return new; end; $$;
create trigger occurrences_updated_at before update on public.occurrences for each row execute function public.set_occurrences_updated_at();

alter table public.occurrences enable row level security;
revoke all on public.occurrences from public, anon, authenticated;
grant select on public.occurrences to anon, authenticated;

create policy occurrences_public_read on public.occurrences for select to anon, authenticated using (
  status in ('scheduled', 'completed') and exists (
    select 1 from public.sessions s
    join public.programs p on p.id = s.program_id
    join public.providers pr on pr.id = p.provider_id
    join public.activity_categories c on c.id = p.activity_category_id
    where s.id = occurrences.session_id and s.status = 'published' and p.status = 'published' and pr.status = 'active' and c.status = 'active'
  ) and (location_id is null or exists (select 1 from public.locations l where l.id = occurrences.location_id and l.status = 'active'))
);
create policy occurrences_member_read on public.occurrences for select to authenticated using (
  exists (select 1 from public.sessions s join public.programs p on p.id = s.program_id where s.id = occurrences.session_id and (public.location_is_member(p.provider_id) or public.has_platform_role('admin'::public.platform_role)))
);

-- TODO-BUSINESS-RULE: Local times in DST gaps or overlaps are rejected until
-- product policy defines a user-facing disambiguation choice.
create function public.occurrence_validate_payload(p_payload jsonb) returns void language plpgsql set search_path = '' as $$
declare
  v_starts timestamp without time zone;
  v_ends timestamp without time zone;
  v_timezone text;
  v_matches integer;
begin
  if (p_payload->>'starts_at') is null or (p_payload->>'ends_at') is null or (p_payload->>'timezone') is null then raise exception 'Occurrence time is required.' using errcode = '22023'; end if;
  if (p_payload->>'starts_at' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$') or (p_payload->>'ends_at' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$') then raise exception 'Occurrence times must use local wall-clock datetime values.' using errcode = '22023'; end if;
  v_starts := (p_payload->>'starts_at')::timestamp without time zone;
  v_ends := (p_payload->>'ends_at')::timestamp without time zone;
  if v_starts >= v_ends then raise exception 'Occurrence times are invalid.' using errcode = '22023'; end if;
  v_timezone := pg_catalog.btrim(p_payload->>'timezone');
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = v_timezone) then raise exception 'Occurrence timezone is invalid.' using errcode = '22023'; end if;
  select count(*) into v_matches from pg_catalog.generate_series(
      pg_catalog.timezone('UTC'::text, v_starts - interval '26 hours'),
      pg_catalog.timezone('UTC'::text, v_starts + interval '26 hours'),
      interval '1 minute'
  ) as candidates(instant)
  where candidates.instant at time zone v_timezone = v_starts;
  if v_matches <> 1 then raise exception 'Occurrence local time falls in a DST gap or overlap.' using errcode = '22023'; end if;
  select count(*) into v_matches from pg_catalog.generate_series(
      pg_catalog.timezone('UTC'::text, v_ends - interval '26 hours'),
      pg_catalog.timezone('UTC'::text, v_ends + interval '26 hours'),
      interval '1 minute'
  ) as candidates(instant)
  where candidates.instant at time zone v_timezone = v_ends;
  if v_matches <> 1 then raise exception 'Occurrence local time falls in a DST gap or overlap.' using errcode = '22023'; end if;
  if (p_payload->>'provenance' is not null and p_payload->>'provenance' not in ('manual','generated','exceptional')) then raise exception 'Occurrence provenance is invalid.' using errcode = '22023'; end if;
end; $$;

create or replace function public.provider_list_occurrences(p_session_id uuid) returns setof public.occurrences language sql stable security definer set search_path = '' as $$
  select o.* from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs p on p.id=s.program_id
  where o.session_id=p_session_id and public.location_is_member(p.provider_id) order by o.starts_at, o.id;
$$;

create or replace function public.provider_create_occurrence(p_session_id uuid, p_payload jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_provider uuid;
begin
  select p.provider_id into v_provider from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if;
  perform public.occurrence_validate_payload(p_payload);
  insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,provenance,generation_key,cancellation_reason)
  values(p_session_id,nullif(p_payload->>'location_id','')::uuid,(p_payload->>'starts_at')::timestamp without time zone at time zone pg_catalog.btrim(p_payload->>'timezone'),(p_payload->>'ends_at')::timestamp without time zone at time zone pg_catalog.btrim(p_payload->>'timezone'),pg_catalog.btrim(p_payload->>'timezone'),coalesce((p_payload->>'provenance')::public.occurrence_provenance,'manual'::public.occurrence_provenance),nullif(pg_catalog.btrim(p_payload->>'generation_key'),''),nullif(pg_catalog.btrim(p_payload->>'cancellation_reason'),'')) returning id into v_id;
  return v_id;
exception when others then if sqlstate in ('22023','22P02','22007','22008','23503','23505') then raise exception 'Occurrence is invalid.' using errcode='22023'; end if; raise;
end; $$;

create or replace function public.provider_update_occurrence(p_occurrence_id uuid, p_payload jsonb, p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid;
begin
  select p.provider_id into v_provider from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs p on p.id=s.program_id where o.id=p_occurrence_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if;
  if not exists(select 1 from public.occurrences where id=p_occurrence_id and updated_at=p_expected_updated_at) then raise exception 'Occurrence changed.' using errcode='40001'; end if;
  perform public.occurrence_validate_payload(p_payload);
  update public.occurrences set location_id=nullif(p_payload->>'location_id','')::uuid, starts_at=(p_payload->>'starts_at')::timestamp without time zone at time zone pg_catalog.btrim(p_payload->>'timezone'), ends_at=(p_payload->>'ends_at')::timestamp without time zone at time zone pg_catalog.btrim(p_payload->>'timezone'), timezone=pg_catalog.btrim(p_payload->>'timezone'), provenance=coalesce((p_payload->>'provenance')::public.occurrence_provenance,'manual'::public.occurrence_provenance), generation_key=nullif(pg_catalog.btrim(p_payload->>'generation_key'),''), cancellation_reason=nullif(pg_catalog.btrim(p_payload->>'cancellation_reason'),'') where id=p_occurrence_id;
end; $$;

create or replace function public.provider_set_occurrence_status(p_occurrence_id uuid, p_status public.occurrence_status, p_reason text, p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid;
begin
  select p.provider_id into v_provider from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs p on p.id=s.program_id where o.id=p_occurrence_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if;
  if not exists(select 1 from public.occurrences where id=p_occurrence_id and updated_at=p_expected_updated_at) then raise exception 'Occurrence changed.' using errcode='40001'; end if;
  if p_status='cancelled' and pg_catalog.char_length(pg_catalog.btrim(coalesce(p_reason,''))) = 0 then raise exception 'Cancellation reason is required.' using errcode='22023'; end if;
  update public.occurrences set status=p_status, cancellation_reason=case when p_status='cancelled' then pg_catalog.left(pg_catalog.btrim(p_reason),240) else null end where id=p_occurrence_id;
end; $$;

create or replace function public.provider_expand_session_occurrences(p_session_id uuid, p_from date, p_to date, p_timezone text, p_start_time time, p_end_time time, p_location_id uuid default null, p_limit integer default 52) returns integer language plpgsql security definer set search_path = '' as $$
declare v_provider uuid; v_start date; v_end date; v_cursor date; v_frequency text; v_interval integer; v_max integer; v_count integer := 0; v_key text; v_inserted uuid;
begin
  select p.provider_id, greatest(coalesce(s.starts_on,p_from),p_from), least(coalesce(s.ends_on,p_to),p_to), s.recurrence->>'frequency', coalesce((s.recurrence->>'interval')::integer,1), coalesce((s.recurrence->>'max_occurrences')::integer,0) into v_provider,v_start,v_end,v_frequency,v_interval,v_max from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if;
  if p_from is null or p_to is null or p_from > p_to or p_limit is null or p_limit < 1 or p_limit > 52 then raise exception 'Occurrence expansion bounds are invalid.' using errcode='22023'; end if;
  if v_frequency not in ('weekly','monthly') or v_max < 1 then return 0; end if;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=pg_catalog.btrim(p_timezone)) or p_end_time <= p_start_time or extract(second from p_start_time) <> 0 or extract(second from p_end_time) <> 0 then raise exception 'Occurrence expansion time is invalid.' using errcode='22023'; end if;
  if p_location_id is not null and not exists(select 1 from public.session_locations where session_id=p_session_id and location_id=p_location_id) then raise exception 'Occurrence location is not applicable.' using errcode='22023'; end if;
  v_end := least(v_end, v_start + (v_max - 1) * case when v_frequency='weekly' then v_interval * 7 else v_interval * 31 end);
  v_cursor := v_start;
  while v_cursor <= v_end and v_count < least(p_limit,v_max) loop
    v_key := v_frequency || ':' || v_cursor::text || ':' || pg_catalog.btrim(p_timezone) || ':' || p_start_time::text || ':' || p_end_time::text;
    v_inserted := null;
    perform public.occurrence_validate_payload(pg_catalog.jsonb_build_object(
      'starts_at', pg_catalog.to_char(v_cursor + p_start_time, 'YYYY-MM-DD"T"HH24:MI'),
      'ends_at', pg_catalog.to_char(v_cursor + p_end_time, 'YYYY-MM-DD"T"HH24:MI'),
      'timezone', pg_catalog.btrim(p_timezone),
      'provenance', 'generated'
    ));
    insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,status,provenance,generation_key)
    values(p_session_id,p_location_id,(v_cursor + p_start_time) at time zone p_timezone,(v_cursor + p_end_time) at time zone p_timezone,p_timezone,'scheduled','generated',v_key) on conflict do nothing returning id into v_inserted;
    if v_inserted is not null then v_count := v_count + 1; end if;
    v_cursor := case when v_frequency='weekly' then v_cursor + (v_interval * 7) else (v_cursor + (v_interval || ' month')::interval)::date end;
  end loop;
  return v_count;
end; $$;

create or replace function public.admin_list_occurrences(p_provider_id uuid) returns setof public.occurrences language sql stable security definer set search_path = '' as $$ select o.* from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs p on p.id=s.program_id where p.provider_id=p_provider_id and public.has_platform_role('admin'::public.platform_role) order by o.starts_at,o.id; $$;
drop function if exists public.public_list_occurrences(uuid);
create function public.public_list_occurrences(p_provider_id uuid) returns table (id uuid, session_id uuid, location_id uuid, starts_at timestamptz, ends_at timestamptz, timezone text, status public.occurrence_status) language sql stable security definer set search_path = '' as $$ select o.id,o.session_id,o.location_id,o.starts_at,o.ends_at,o.timezone,o.status from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs p on p.id=s.program_id join public.providers pr on pr.id=p.provider_id join public.activity_categories c on c.id=p.activity_category_id where p.provider_id=p_provider_id and o.status in ('scheduled','completed') and s.status='published' and p.status='published' and pr.status='active' and c.status='active' and (o.location_id is null or exists(select 1 from public.locations l where l.id=o.location_id and l.status='active')) order by o.starts_at,o.id; $$;

alter table public.admin_audit_events drop constraint if exists admin_audit_events_target_check;
alter table public.admin_audit_events add constraint admin_audit_events_target_check check (target_type in ('provider','location','program','session','occurrence','import_batch','import_record','claim','membership'));

create function public.audit_occurrence_material_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_action text := case when tg_op='INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end; v_summary jsonb := '{}'::jsonb;
begin
  if current_user not in ('authenticated','postgres') then return new; end if;
  if old.status is not null or new.status is not null then v_summary := pg_catalog.jsonb_build_object('status_before',old.status::text,'status_after',new.status::text); end if;
  insert into public.admin_audit_events(actor_profile_id,action,target_type,target_id,summary) values((select auth.uid()),v_action,'occurrence',coalesce(new.id,old.id),v_summary);
  return new;
end; $$;
create trigger occurrences_admin_audit after insert or update on public.occurrences for each row execute function public.audit_occurrence_material_change();

create function public.record_occurrence_audit_event(p_provider_id uuid, p_target_id uuid, p_outcome text, p_reason text default 'occurrence_mutation_failed', p_correlation_id text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_target_provider uuid; v_target_id uuid := nullif(p_target_id, '00000000-0000-0000-0000-000000000000'::uuid);
begin
  if (select auth.uid()) is null then raise exception 'Authentication required.' using errcode='42501'; end if;
  if p_outcome not in ('invalid','failed','rejected') then raise exception 'Occurrence audit payload is invalid.' using errcode='22023'; end if;
  if p_provider_id is null or not public.location_is_member(p_provider_id) then raise exception 'Provider membership required.' using errcode='42501'; end if;
  if v_target_id is not null then
    select p.provider_id into v_target_provider from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs p on p.id=s.program_id where o.id=v_target_id;
    if v_target_provider is null or v_target_provider <> p_provider_id then raise exception 'Occurrence audit target is invalid.' using errcode='42501'; end if;
  end if;
  insert into public.admin_audit_events(actor_profile_id,action,target_type,target_id,outcome,correlation_id,summary) values((select auth.uid()),'status_change','occurrence',v_target_id,p_outcome,coalesce(nullif(pg_catalog.btrim(p_correlation_id),''),pg_catalog.txid_current()::text),pg_catalog.jsonb_build_object('reason',pg_catalog.left(coalesce(p_reason,'occurrence_mutation_failed'),80))) returning id into v_id;
  return v_id;
end; $$;

revoke all on public.occurrences from public,anon,authenticated;
grant select on public.occurrences to anon,authenticated;
revoke all on function public.occurrence_validate_payload(jsonb),public.provider_list_occurrences(uuid),public.provider_create_occurrence(uuid,jsonb),public.provider_update_occurrence(uuid,jsonb,timestamptz),public.provider_set_occurrence_status(uuid,public.occurrence_status,text,timestamptz),public.provider_expand_session_occurrences(uuid,date,date,text,time,time,uuid,integer),public.admin_list_occurrences(uuid),public.public_list_occurrences(uuid),public.record_occurrence_audit_event(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.provider_list_occurrences(uuid),public.provider_create_occurrence(uuid,jsonb),public.provider_update_occurrence(uuid,jsonb,timestamptz),public.provider_set_occurrence_status(uuid,public.occurrence_status,text,timestamptz),public.provider_expand_session_occurrences(uuid,date,date,text,time,time,uuid,integer) to authenticated;
grant execute on function public.admin_list_occurrences(uuid) to authenticated;
grant execute on function public.public_list_occurrences(uuid) to anon,authenticated;
grant execute on function public.record_occurrence_audit_event(uuid,uuid,text,text,text) to authenticated;
