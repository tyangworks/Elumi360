revoke select on table public.provider_import_batches from authenticated;
revoke select on table public.provider_import_records from authenticated;

drop policy provider_import_batches_select_admin on public.provider_import_batches;
drop policy provider_import_records_select_admin on public.provider_import_records;
drop policy provider_claim_requests_select_admin on public.provider_claim_requests;

create function public.get_admin_import_records()
returns table (
  id uuid,
  batch_id uuid,
  source_key text,
  source_run_id text,
  source_record_id text,
  normalized_slug text,
  normalized_name text,
  status public.provider_import_record_status,
  provider_id uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;

  return query
  select r.id, r.batch_id, b.source_key, b.source_run_id, r.source_record_id, r.normalized_slug,
    r.normalized_name, r.status, r.provider_id, r.created_at
  from public.provider_import_records r
  join public.provider_import_batches b on b.id = r.batch_id
  where r.status = 'pending'::public.provider_import_record_status
  order by r.created_at asc;
end;
$$;

create function public.get_admin_claim_requests()
returns table (
  id uuid,
  provider_id uuid,
  claimant_profile_id uuid,
  status public.provider_claim_request_status,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;

  return query
  select c.id, c.provider_id, c.claimant_profile_id, c.status, c.created_at
  from public.provider_claim_requests c
  where c.status = 'pending'::public.provider_claim_request_status
  order by c.created_at asc;
end;
$$;

revoke all on function public.get_admin_import_records() from public, anon, authenticated;
revoke all on function public.get_admin_claim_requests() from public, anon, authenticated;
grant execute on function public.get_admin_import_records() to authenticated;
grant execute on function public.get_admin_claim_requests() to authenticated;
