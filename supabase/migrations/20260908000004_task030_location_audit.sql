alter table public.admin_audit_events
  drop constraint admin_audit_events_action_check,
  drop constraint admin_audit_events_target_check;

alter table public.admin_audit_events
  add constraint admin_audit_events_action_check
    check (action in ('create','update','status_change','import','export','claim_review')),
  add constraint admin_audit_events_target_check
    check (target_type in ('provider','location','import_batch','import_record','claim','membership'));

create or replace function public.audit_material_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_action text;
  v_target_type text;
  v_target_id uuid;
  v_summary jsonb := '{}'::jsonb;
  v_old_status text;
  v_new_status text;
begin
  if current_user not in ('authenticated', 'postgres') then return new; end if;
  if tg_table_name = 'providers' then
    v_target_type := 'provider'; v_target_id := coalesce(new.id, old.id);
    v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
    v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'locations' then
    v_target_type := 'location'; v_target_id := coalesce(new.id, old.id);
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

revoke all on function public.audit_material_change() from public, anon, authenticated;
grant execute on function public.audit_material_change() to authenticated;

create or replace function public.record_location_audit_event(
  p_target_id uuid default null,
  p_outcome text default 'failed',
  p_reason text default 'location_mutation_failed',
  p_correlation_id text default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if p_outcome not in ('invalid', 'failed', 'rejected') then raise exception 'Invalid audit outcome.' using errcode = '22023'; end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, correlation_id, outcome, summary)
  values ((select auth.uid()), 'status_change', 'location', p_target_id,
    coalesce(nullif(pg_catalog.btrim(p_correlation_id), ''), pg_catalog.txid_current()::text),
    p_outcome, pg_catalog.jsonb_build_object('reason', pg_catalog.left(coalesce(p_reason, 'location_mutation_failed'), 80)))
  returning id into v_id;
  return v_id;
end; $$;

revoke all on function public.record_location_audit_event(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_location_audit_event(uuid, text, text, text) to authenticated;

create trigger locations_admin_audit
after insert or update on public.locations
for each row execute function public.audit_material_change();
