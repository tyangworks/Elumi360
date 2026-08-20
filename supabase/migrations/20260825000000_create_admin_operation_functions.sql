create function public.publish_provider_import_record(p_record_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_record record;
  v_pending_count integer;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;

  select id, batch_id, provider_id, status
  into v_record
  from public.provider_import_records
  where id = p_record_id
  for update;

  if not found or v_record.provider_id is null
    or v_record.status <> 'pending'::public.provider_import_record_status then
    raise exception using errcode = 'P0001', message = 'Import record is not publishable.';
  end if;

  update public.providers
  set status = 'active'::public.provider_status
  where id = v_record.provider_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'Provider is unavailable.';
  end if;

  update public.provider_import_records
  set status = 'published'::public.provider_import_record_status
  where id = v_record.id;

  select count(*)
  into v_pending_count
  from public.provider_import_records
  where batch_id = v_record.batch_id
    and status = 'pending'::public.provider_import_record_status;

  if v_pending_count = 0 then
    update public.provider_import_batches
    set status = 'completed'::public.provider_import_batch_status
    where id = v_record.batch_id;
  end if;

  return v_record.id;
end;
$$;

create function public.review_provider_claim_request(
  p_claim_id uuid,
  p_decision text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim record;
  v_active_owner uuid;
  v_decision text := pg_catalog.lower(pg_catalog.btrim(p_decision));
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;

  if v_decision not in ('approve', 'reject') then
    raise exception using errcode = 'P0001', message = 'Claim decision is invalid.';
  end if;

  select id, provider_id, claimant_profile_id, status
  into v_claim
  from public.provider_claim_requests
  where id = p_claim_id
  for update;

  if not found or v_claim.status <> 'pending'::public.provider_claim_request_status then
    raise exception using errcode = 'P0001', message = 'Claim request is not reviewable.';
  end if;

  if v_decision = 'reject' then
    update public.provider_claim_requests
    set status = 'rejected'::public.provider_claim_request_status
    where id = v_claim.id;
    return v_claim.id;
  end if;

  select profile_id
  into v_active_owner
  from public.provider_memberships
  where provider_id = v_claim.provider_id
    and role = 'owner'::public.provider_membership_role
    and status = 'active'::public.provider_membership_status
  for update;

  if v_active_owner is not null and v_active_owner <> v_claim.claimant_profile_id then
    raise exception using errcode = 'P0001', message = 'Provider already has an active owner.';
  end if;

  insert into public.provider_memberships (
    provider_id,
    profile_id,
    role,
    status
  )
  values (
    v_claim.provider_id,
    v_claim.claimant_profile_id,
    'owner'::public.provider_membership_role,
    'active'::public.provider_membership_status
  )
  on conflict (provider_id, profile_id)
  do update set
    role = 'owner'::public.provider_membership_role,
    status = 'active'::public.provider_membership_status;

  update public.provider_claim_requests
  set status = 'approved'::public.provider_claim_request_status
  where id = v_claim.id;

  return v_claim.id;
end;
$$;

revoke all on function public.publish_provider_import_record(uuid) from public, anon, authenticated;
revoke all on function public.review_provider_claim_request(uuid, text) from public, anon, authenticated;
grant execute on function public.publish_provider_import_record(uuid) to authenticated;
grant execute on function public.review_provider_claim_request(uuid, text) to authenticated;
