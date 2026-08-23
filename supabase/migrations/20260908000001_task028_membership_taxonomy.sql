create or replace function public.review_provider_claim_request(p_claim_id uuid, p_decision text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_claim record; v_active_owner uuid; v_decision text := pg_catalog.lower(pg_catalog.btrim(p_decision));
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Operation authorization denied.'; end if;
  if v_decision not in ('approve','reject') then raise exception using errcode = 'P0001', message = 'Claim decision is invalid.'; end if;
  select id, provider_id, claimant_profile_id, status into v_claim from public.provider_claim_requests where id = p_claim_id for update;
  if not found or v_claim.status <> 'pending'::public.provider_claim_request_status then raise exception using errcode = 'P0001', message = 'Claim request is not reviewable.'; end if;
  if v_decision = 'reject' then update public.provider_claim_requests set status = 'rejected'::public.provider_claim_request_status where id = v_claim.id; return v_claim.id; end if;
  select profile_id into v_active_owner from public.provider_memberships where provider_id = v_claim.provider_id and role = 'owner'::public.provider_membership_role and status = 'active'::public.provider_membership_status for update;
  insert into public.provider_memberships(provider_id, profile_id, role, status)
  values (v_claim.provider_id, v_claim.claimant_profile_id, case when v_active_owner is null then 'owner'::public.provider_membership_role else 'staff'::public.provider_membership_role end, 'active'::public.provider_membership_status)
  on conflict (provider_id, profile_id) do update set status = 'active'::public.provider_membership_status;
  update public.provider_claim_requests set status = 'approved'::public.provider_claim_request_status where id = v_claim.id;
  return v_claim.id;
end; $$;

create or replace function public.provider_get_taxonomy(p_provider_id uuid)
returns jsonb language sql security definer stable set search_path = '' as $$
  select jsonb_build_object(
    'provider_type_ids', coalesce((select jsonb_agg(provider_type_id order by provider_type_id) from public.provider_provider_types where provider_id = p_provider_id), '[]'::jsonb),
    'activity_category_ids', coalesce((select jsonb_agg(activity_category_id order by activity_category_id) from public.provider_activity_categories where provider_id = p_provider_id), '[]'::jsonb)
  )
  where exists (select 1 from public.provider_memberships where provider_id = p_provider_id and profile_id = (select auth.uid()) and status = 'active'::public.provider_membership_status);
$$;

create or replace function public.provider_assign_taxonomy(p_provider_id uuid, p_provider_type_ids uuid[] default '{}', p_activity_category_ids uuid[] default '{}')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.provider_memberships where provider_id = p_provider_id and profile_id = (select auth.uid()) and status = 'active'::public.provider_membership_status) then raise exception using errcode = '42501', message = 'Provider membership required.'; end if;
  if exists (select 1 from public.provider_types where id = any(coalesce(p_provider_type_ids,'{}')) and status <> 'active') or exists (select 1 from public.activity_categories where id = any(coalesce(p_activity_category_ids,'{}')) and status <> 'active') then raise exception using errcode = '23514', message = 'Deprecated taxonomy cannot receive a new assignment.'; end if;
  delete from public.provider_provider_types where provider_id = p_provider_id;
  delete from public.provider_activity_categories where provider_id = p_provider_id;
  insert into public.provider_provider_types(provider_id, provider_type_id) select p_provider_id, id from unnest(coalesce(p_provider_type_ids,'{}')) id;
  insert into public.provider_activity_categories(provider_id, activity_category_id) select p_provider_id, id from unnest(coalesce(p_activity_category_ids,'{}')) id;
end; $$;

create or replace function public.admin_list_provider_memberships(p_provider_id uuid)
returns table(provider_id uuid, profile_id uuid, display_name text, role public.provider_membership_role, status public.provider_membership_status, created_at timestamptz, updated_at timestamptz)
language sql security definer stable set search_path = '' as $$
  select m.provider_id, m.profile_id, p.display_name, m.role, m.status, m.created_at, m.updated_at
  from public.provider_memberships m join public.profiles p on p.id = m.profile_id
  where m.provider_id = p_provider_id and public.has_platform_role('admin'::public.platform_role)
  order by m.created_at, m.profile_id;
$$;

create or replace function public.provider_list_memberships(p_provider_id uuid)
returns table(profile_id uuid, display_name text, role public.provider_membership_role, status public.provider_membership_status)
language sql security definer stable set search_path = '' as $$
  select m.profile_id, p.display_name, m.role, m.status
  from public.provider_memberships m join public.profiles p on p.id = m.profile_id
  where m.provider_id = p_provider_id
    and exists (select 1 from public.provider_memberships own where own.provider_id = p_provider_id and own.profile_id = (select auth.uid()) and own.status = 'active'::public.provider_membership_status)
  order by m.created_at, m.profile_id;
$$;

revoke all on function public.provider_get_taxonomy(uuid), public.provider_assign_taxonomy(uuid,uuid[],uuid[]), public.admin_list_provider_memberships(uuid), public.provider_list_memberships(uuid) from public, anon, authenticated;
grant execute on function public.provider_get_taxonomy(uuid), public.provider_assign_taxonomy(uuid,uuid[],uuid[]), public.admin_list_provider_memberships(uuid), public.provider_list_memberships(uuid) to authenticated;
