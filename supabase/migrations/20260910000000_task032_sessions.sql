create type public.session_status as enum ('draft', 'active', 'published', 'archived');

create function public.session_recurrence_is_valid(p_recurrence jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare v_frequency text := p_recurrence->>'frequency'; v_interval integer := coalesce((p_recurrence->>'interval')::integer, 1); v_max integer := coalesce((p_recurrence->>'max_occurrences')::integer, 0);
begin
  if coalesce(p_recurrence, '{}'::jsonb) = '{}'::jsonb then return true; end if;
  return jsonb_typeof(p_recurrence) = 'object' and v_frequency in ('weekly','monthly') and v_interval between 1 and 12 and v_max between 1 and 52;
exception when others then return false;
end; $$;

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  slug text not null,
  title_en text not null,
  title_zh text not null,
  term_en text,
  term_zh text,
  starts_on date,
  ends_on date,
  recurrence jsonb not null default '{}'::jsonb,
  status public.session_status not null default 'draft',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint sessions_slug_check check (slug = pg_catalog.lower(pg_catalog.btrim(slug)) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and pg_catalog.char_length(slug) between 1 and 120),
  constraint sessions_title_en_check check (pg_catalog.char_length(title_en) between 1 and 200 and title_en = pg_catalog.btrim(title_en)),
  constraint sessions_title_zh_check check (pg_catalog.char_length(title_zh) between 1 and 200 and title_zh = pg_catalog.btrim(title_zh)),
  constraint sessions_term_en_check check (term_en is null or pg_catalog.char_length(term_en) between 1 and 160),
  constraint sessions_term_zh_check check (term_zh is null or pg_catalog.char_length(term_zh) between 1 and 160),
  constraint sessions_date_check check (starts_on is null and ends_on is null or starts_on is not null and ends_on is not null and starts_on <= ends_on),
  constraint sessions_recurrence_check check (public.session_recurrence_is_valid(recurrence))
);

create unique index sessions_program_slug_unique on public.sessions(program_id, slug);
create index sessions_public_index on public.sessions(status, program_id, updated_at desc, id);

create table public.session_locations (
  session_id uuid not null references public.sessions(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (session_id, location_id)
);
create index session_locations_location_idx on public.session_locations(location_id, session_id);

create function public.set_sessions_updated_at() returns trigger language plpgsql security definer set search_path = '' as $$ begin new.updated_at = pg_catalog.now(); return new; end; $$;
create trigger sessions_updated_at before update on public.sessions for each row execute function public.set_sessions_updated_at();

alter table public.sessions enable row level security;
alter table public.session_locations enable row level security;
revoke all on public.sessions, public.session_locations from public, anon, authenticated;
grant select on public.sessions, public.session_locations to anon, authenticated;

create policy sessions_public_read on public.sessions for select to anon, authenticated using (status = 'published' and exists (select 1 from public.programs p join public.providers pr on pr.id = p.provider_id join public.activity_categories c on c.id = p.activity_category_id where p.id = sessions.program_id and p.status = 'published' and pr.status = 'active' and c.status = 'active'));
create policy sessions_member_read on public.sessions for select to authenticated using (exists (select 1 from public.programs p where p.id = sessions.program_id and (public.location_is_member(p.provider_id) or public.has_platform_role('admin'::public.platform_role))));
create policy session_locations_public_read on public.session_locations for select to anon, authenticated using (exists (select 1 from public.sessions s join public.programs p on p.id = s.program_id join public.providers pr on pr.id = p.provider_id join public.locations l on l.id = session_locations.location_id where s.id = session_locations.session_id and s.status = 'published' and p.status = 'published' and pr.status = 'active' and l.status = 'active'));
create policy session_locations_member_read on public.session_locations for select to authenticated using (exists (select 1 from public.sessions s join public.programs p on p.id = s.program_id where s.id = session_locations.session_id and (public.location_is_member(p.provider_id) or public.has_platform_role('admin'::public.platform_role))));

create or replace function public.session_validate_payload(p_payload jsonb) returns void language plpgsql set search_path = '' as $$
begin
  if pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')) !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or pg_catalog.char_length(coalesce(p_payload->>'title_en','')) not between 1 and 200 or pg_catalog.char_length(coalesce(p_payload->>'title_zh','')) not between 1 and 200 or not public.session_recurrence_is_valid(coalesce(p_payload->'recurrence','{}'::jsonb)) then raise exception 'Session is invalid.' using errcode = '22023'; end if;
  if (p_payload->>'starts_on') is not null and (p_payload->>'ends_on') is not null and (p_payload->>'starts_on')::date > (p_payload->>'ends_on')::date then raise exception 'Session dates are invalid.' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_payload->'location_ids','[]'::jsonb)) <> 'array' then raise exception 'Session locations are invalid.' using errcode = '22023'; end if;
end; $$;

create or replace function public.provider_list_sessions(p_provider_id uuid) returns setof public.sessions language sql stable security definer set search_path = '' as $$ select s.* from public.sessions s join public.programs p on p.id = s.program_id where p.provider_id = p_provider_id and public.location_is_member(p_provider_id) order by s.updated_at desc, s.id; $$;
create or replace function public.provider_create_session(p_program_id uuid, p_payload jsonb) returns uuid language plpgsql security definer set search_path = '' as $$ declare v_id uuid; v_provider uuid; v_location uuid; begin select provider_id into v_provider from public.programs where id = p_program_id; if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if; perform public.session_validate_payload(p_payload); insert into public.sessions(program_id,slug,title_en,title_zh,term_en,term_zh,starts_on,ends_on,recurrence) values (p_program_id,lower(btrim(p_payload->>'slug')),btrim(p_payload->>'title_en'),btrim(p_payload->>'title_zh'),nullif(p_payload->>'term_en',''),nullif(p_payload->>'term_zh',''),nullif(p_payload->>'starts_on','')::date,nullif(p_payload->>'ends_on','')::date,coalesce(p_payload->'recurrence','{}'::jsonb)) returning id into v_id; for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop if not exists(select 1 from public.locations where id=v_location and provider_id=v_provider) then raise exception 'Location must belong to the Provider.' using errcode='22023'; end if; insert into public.session_locations values(v_id,v_location); end loop; return v_id; exception when others then if sqlstate in ('22023','22P02','22003') then raise exception 'Session is invalid.' using errcode='22023'; end if; raise; end; $$;
create or replace function public.provider_update_session(p_session_id uuid,p_payload jsonb,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$ declare v_provider uuid; v_location uuid; begin select p.provider_id into v_provider from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id for update; if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if; if not exists(select 1 from public.sessions where id=p_session_id and updated_at=p_expected_updated_at) then raise exception 'Session changed.' using errcode='40001'; end if; perform public.session_validate_payload(p_payload); update public.sessions set slug=lower(btrim(p_payload->>'slug')),title_en=btrim(p_payload->>'title_en'),title_zh=btrim(p_payload->>'title_zh'),term_en=nullif(p_payload->>'term_en',''),term_zh=nullif(p_payload->>'term_zh',''),starts_on=nullif(p_payload->>'starts_on','')::date,ends_on=nullif(p_payload->>'ends_on','')::date,recurrence=coalesce(p_payload->'recurrence','{}'::jsonb) where id=p_session_id; delete from public.session_locations where session_id=p_session_id; for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop if not exists(select 1 from public.locations where id=v_location and provider_id=v_provider) then raise exception 'Location must belong to the Provider.' using errcode='22023'; end if; insert into public.session_locations values(p_session_id,v_location); end loop; exception when others then if sqlstate in ('22023','22P02','22003') then raise exception 'Session is invalid.' using errcode='22023'; end if; raise; end; $$;
create or replace function public.provider_set_session_status(p_session_id uuid,p_status public.session_status,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$ declare v_provider uuid; begin select p.provider_id into v_provider from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id for update; if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if; if not exists(select 1 from public.sessions where id=p_session_id and updated_at=p_expected_updated_at) then raise exception 'Session changed.' using errcode='40001'; end if; if p_status='published' and not exists(select 1 from public.sessions s join public.programs p on p.id=s.program_id join public.providers pr on pr.id=p.provider_id where s.id=p_session_id and p.status='published' and pr.status='active') then raise exception 'Session cannot be published.' using errcode='22023'; end if; update public.sessions set status=p_status where id=p_session_id; end; $$;
create or replace function public.admin_list_sessions(p_provider_id uuid) returns setof public.sessions language sql stable security definer set search_path = '' as $$ select s.* from public.sessions s join public.programs p on p.id=s.program_id where p.provider_id=p_provider_id and public.has_platform_role('admin'::public.platform_role) order by s.updated_at desc,s.id; $$;
create or replace function public.public_list_sessions(p_provider_id uuid) returns setof public.sessions language sql stable security definer set search_path = '' as $$ select s.* from public.sessions s join public.programs p on p.id=s.program_id join public.providers pr on pr.id=p.provider_id where p.provider_id=p_provider_id and s.status='published' and p.status='published' and pr.status='active' order by s.updated_at desc,s.id; $$;

alter table public.admin_audit_events drop constraint if exists admin_audit_events_target_check;
alter table public.admin_audit_events add constraint admin_audit_events_target_check check (target_type in ('provider','location','program','session','import_batch','import_record','claim','membership'));
create trigger sessions_admin_audit after insert or update on public.sessions for each row execute function public.audit_material_change();
create or replace function public.audit_material_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_action text; v_target_type text; v_target_id uuid; v_summary jsonb := '{}'::jsonb; v_old_status text; v_new_status text;
begin
  if current_user not in ('authenticated', 'postgres') then return new; end if;
  if tg_table_name = 'providers' then v_target_type := 'provider'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
  elsif tg_table_name = 'provider_import_batches' then v_target_type := 'import_batch'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'import' else 'status_change' end;
  elsif tg_table_name = 'provider_import_records' then v_target_type := 'import_record'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'import' else 'status_change' end;
  elsif tg_table_name = 'provider_claim_requests' then if not public.has_platform_role('admin'::public.platform_role) then return new; end if; v_target_type := 'claim'; v_target_id := coalesce(new.id, old.id); v_action := 'claim_review';
  elsif tg_table_name = 'provider_memberships' then v_target_type := 'membership'; v_target_id := coalesce(new.provider_id, old.provider_id); v_action := case when tg_op = 'INSERT' then 'create' else 'update' end;
  elsif tg_table_name = 'locations' then v_target_type := 'location'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
  elsif tg_table_name = 'programs' then v_target_type := 'program'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
  elsif tg_table_name = 'sessions' then v_target_type := 'session'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
  else return new; end if;
  v_old_status := old.status::text; v_new_status := new.status::text;
  if v_old_status is not null or v_new_status is not null then v_summary := pg_catalog.jsonb_build_object('status_before', v_old_status, 'status_after', v_new_status); end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, summary) values ((select auth.uid()), v_action, v_target_type, v_target_id, v_summary);
  return new;
end; $$;

create or replace function public.public_list_sessions(p_provider_id uuid) returns setof public.sessions language sql stable security definer set search_path = '' as $$
  select s.* from public.sessions s join public.programs p on p.id=s.program_id join public.providers pr on pr.id=p.provider_id join public.activity_categories c on c.id=p.activity_category_id
  where p.provider_id=p_provider_id and s.status='published' and p.status='published' and pr.status='active' and c.status='active' order by s.updated_at desc,s.id;
$$;

create or replace function public.provider_set_session_status(p_session_id uuid,p_status public.session_status,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid;
begin
  select p.provider_id into v_provider from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  if not exists(select 1 from public.sessions where id=p_session_id and updated_at=p_expected_updated_at) then raise exception 'Session changed.' using errcode = '40001'; end if;
  if p_status='published' and not exists(select 1 from public.sessions s join public.programs p on p.id=s.program_id join public.providers pr on pr.id=p.provider_id join public.activity_categories c on c.id=p.activity_category_id where s.id=p_session_id and p.status='published' and pr.status='active' and c.status='active') then raise exception 'Session cannot be published.' using errcode='22023'; end if;
  update public.sessions set status=p_status where id=p_session_id;
end; $$;

drop function if exists public.record_session_audit_event(uuid,text,text,text);
create function public.record_session_audit_event(p_provider_id uuid, p_target_id uuid default null, p_outcome text default 'failed', p_reason text default 'session_mutation_failed', p_correlation_id text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_session_provider uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if p_outcome not in ('invalid','failed','rejected') then raise exception 'Invalid audit outcome.' using errcode = '22023'; end if;
  if p_provider_id is null or not public.location_is_member(p_provider_id) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  if p_target_id is null then
    if p_outcome not in ('invalid','failed','rejected') then raise exception 'Session target required.' using errcode = '22023'; end if;
  else
    select p.provider_id into v_session_provider from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_target_id;
    if v_session_provider is null or v_session_provider <> p_provider_id then raise exception 'Session audit target is invalid.' using errcode = '42501'; end if;
  end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, correlation_id, outcome, summary)
  values ((select auth.uid()), 'status_change', 'session', p_target_id, coalesce(nullif(pg_catalog.btrim(p_correlation_id), ''), pg_catalog.txid_current()::text), p_outcome, pg_catalog.jsonb_build_object('reason', pg_catalog.left(coalesce(p_reason, 'session_mutation_failed'), 80))) returning id into v_id;
  return v_id;
end; $$;

revoke all on function public.session_recurrence_is_valid(jsonb),public.session_validate_payload(jsonb),public.provider_list_sessions(uuid),public.provider_create_session(uuid,jsonb),public.provider_update_session(uuid,jsonb,timestamptz),public.provider_set_session_status(uuid,public.session_status,timestamptz),public.admin_list_sessions(uuid),public.public_list_sessions(uuid),public.record_session_audit_event(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.provider_list_sessions(uuid),public.provider_create_session(uuid,jsonb),public.provider_update_session(uuid,jsonb,timestamptz),public.provider_set_session_status(uuid,public.session_status,timestamptz) to authenticated;
grant execute on function public.admin_list_sessions(uuid) to authenticated;
grant execute on function public.public_list_sessions(uuid) to anon,authenticated;
grant execute on function public.record_session_audit_event(uuid,uuid,text,text,text) to authenticated;
