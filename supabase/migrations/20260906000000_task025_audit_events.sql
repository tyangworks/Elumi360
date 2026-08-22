create table public.admin_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  outcome text not null default 'success',
  correlation_id text not null default pg_catalog.txid_current()::text,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default pg_catalog.now(),
  constraint admin_audit_events_action_check check (action in ('create','update','status_change','import','export','claim_review')),
  constraint admin_audit_events_target_check check (target_type in ('provider','import_batch','import_record','claim','membership')),
  constraint admin_audit_events_outcome_check check (outcome in ('success','duplicate','invalid','failed','rejected')),
  constraint admin_audit_events_summary_check check (pg_catalog.jsonb_typeof(summary) = 'object' and pg_catalog.octet_length(summary::text) <= 4096),
  constraint admin_audit_events_correlation_check check (pg_catalog.char_length(correlation_id) between 1 and 120)
);

create index admin_audit_events_created_at_idx on public.admin_audit_events (created_at desc, id desc);
create index admin_audit_events_target_idx on public.admin_audit_events (target_type, target_id, created_at desc);
create index admin_audit_events_action_idx on public.admin_audit_events (action, created_at desc);

alter table public.admin_audit_events enable row level security;
revoke all on table public.admin_audit_events from public, anon, authenticated;

create or replace function public.record_admin_audit_event(
  p_action text,
  p_target_type text,
  p_target_id uuid default null,
  p_correlation_id text default null,
  p_outcome text default 'success',
  p_summary jsonb default '{}'::jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_summary jsonb := '{}'::jsonb;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Audit authorization required.';
  end if;
  if pg_catalog.jsonb_typeof(coalesce(p_summary, '{}'::jsonb)) = 'object' then
    v_summary := pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
      'changed_fields', case when pg_catalog.jsonb_typeof(p_summary->'changed_fields') = 'array' then p_summary->'changed_fields' end,
      'count', case when pg_catalog.jsonb_typeof(p_summary->'count') = 'number' then p_summary->'count' end,
      'total_rows', case when pg_catalog.jsonb_typeof(p_summary->'total_rows') = 'number' then p_summary->'total_rows' end,
      'committed', case when pg_catalog.jsonb_typeof(p_summary->'committed') = 'number' then p_summary->'committed' end,
      'duplicate', case when pg_catalog.jsonb_typeof(p_summary->'duplicate') = 'number' then p_summary->'duplicate' end,
      'skipped', case when pg_catalog.jsonb_typeof(p_summary->'skipped') = 'number' then p_summary->'skipped' end,
      'failed', case when pg_catalog.jsonb_typeof(p_summary->'failed') = 'number' then p_summary->'failed' end,
      'filtered', case when pg_catalog.jsonb_typeof(p_summary->'filtered') = 'boolean' then p_summary->'filtered' end,
      'status', case when pg_catalog.jsonb_typeof(p_summary->'status') = 'string' then pg_catalog.left(p_summary->>'status', 40) end,
      'status_before', case when pg_catalog.jsonb_typeof(p_summary->'status_before') = 'string' then pg_catalog.left(p_summary->>'status_before', 40) end,
      'status_after', case when pg_catalog.jsonb_typeof(p_summary->'status_after') = 'string' then pg_catalog.left(p_summary->>'status_after', 40) end,
      'reason', case when pg_catalog.jsonb_typeof(p_summary->'reason') = 'string' then pg_catalog.left(p_summary->>'reason', 80) end
    ));
  end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, correlation_id, outcome, summary)
  values ((select auth.uid()), p_action, p_target_type, p_target_id,
    coalesce(nullif(pg_catalog.btrim(p_correlation_id), ''), pg_catalog.txid_current()::text),
    coalesce(p_outcome, 'success'), v_summary)
  returning id into v_id;
  return v_id;
end; $$;

create or replace function public.get_admin_audit_events(
  p_action text default null, p_target_type text default null,
  p_outcome text default null, p_correlation_id text default null,
  p_limit integer default 100
)
returns setof public.admin_audit_events
language sql security definer set search_path = '' as $$
  select e.* from public.admin_audit_events e
  where public.has_platform_role('admin'::public.platform_role)
    and (p_action is null or e.action = p_action)
    and (p_target_type is null or e.target_type = p_target_type)
    and (p_outcome is null or e.outcome = p_outcome)
    and (p_correlation_id is null or e.correlation_id = p_correlation_id)
  order by e.created_at desc, e.id desc
  limit least(greatest(coalesce(p_limit, 100), 1), 250)
$$;

create or replace function public.audit_material_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_action text; v_target_type text; v_target_id uuid; v_summary jsonb := '{}'::jsonb; v_old_status text; v_new_status text;
begin
  if current_user not in ('authenticated', 'postgres') then return new; end if;
  if tg_table_name = 'providers' then
    v_target_type := 'provider'; v_target_id := coalesce(new.id, old.id);
    v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
    v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_import_batches' then
    v_target_type := 'import_batch'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'import' else 'status_change' end;
    v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_import_records' then
    v_target_type := 'import_record'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'import' else 'status_change' end;
    v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_claim_requests' then
    if not public.has_platform_role('admin'::public.platform_role) then return new; end if;
    v_target_type := 'claim'; v_target_id := coalesce(new.id, old.id); v_action := 'claim_review';
    v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_memberships' then
    v_target_type := 'membership'; v_target_id := coalesce(new.provider_id, old.provider_id); v_action := case when tg_op = 'INSERT' then 'create' else 'update' end;
    v_old_status := old.status::text; v_new_status := new.status::text;
  else return new; end if;
  if v_old_status is not null or v_new_status is not null then
    v_summary := pg_catalog.jsonb_build_object('status_before', v_old_status, 'status_after', v_new_status);
  end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, summary)
  values ((select auth.uid()), v_action, v_target_type, v_target_id, v_summary);
  return new;
end; $$;

create trigger providers_admin_audit after insert or update on public.providers for each row execute function public.audit_material_change();
create trigger provider_import_batches_admin_audit after insert or update on public.provider_import_batches for each row execute function public.audit_material_change();
create trigger provider_import_records_admin_audit after insert or update on public.provider_import_records for each row execute function public.audit_material_change();
create trigger provider_claim_requests_admin_audit after insert or update on public.provider_claim_requests for each row execute function public.audit_material_change();
create trigger provider_memberships_admin_audit after insert or update on public.provider_memberships for each row execute function public.audit_material_change();

revoke all on function public.record_admin_audit_event(text, text, uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.get_admin_audit_events(text, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.audit_material_change() from public, anon, authenticated;
grant execute on function public.record_admin_audit_event(text, text, uuid, text, text, jsonb) to authenticated;
grant execute on function public.get_admin_audit_events(text, text, text, text, integer) to authenticated;
