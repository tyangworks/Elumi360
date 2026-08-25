-- Keep applicant reads column-isolated from admin-only review attribution.
revoke select on table public.provider_claim_requests from authenticated;
grant select (
  id, provider_id, claimant_profile_id, status, relationship_declaration,
  applicant_note, decision_reason, reviewed_at, created_at, updated_at
) on table public.provider_claim_requests to authenticated;

create or replace function public.enforce_provider_claim_evidence_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(new.claim_id::text)::bigint
  );
  select count(*)::integer into v_count
  from public.provider_claim_evidence
  where claim_id = new.claim_id;
  if v_count >= 3 then
    raise exception using errcode = 'check_violation',
      message = 'A claim may contain at most three evidence files.';
  end if;
  return new;
end;
$$;

drop trigger if exists provider_claim_evidence_limit on public.provider_claim_evidence;
create trigger provider_claim_evidence_limit
before insert on public.provider_claim_evidence
for each row execute function public.enforce_provider_claim_evidence_limit();

create or replace function public.claim_evidence_storage_insert_allowed(p_name text)
returns boolean
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_claim_id uuid;
  v_count integer;
begin
  if split_part(p_name, '/', 1) !~
    '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  then return false; end if;
  v_claim_id := split_part(p_name, '/', 1)::uuid;
  if not exists (
    select 1 from public.provider_claim_requests c
    where c.id = v_claim_id
      and c.claimant_profile_id = auth.uid()
      and c.status in ('pending','needs_information')
  ) then return false; end if;
  select count(*)::integer into v_count
  from storage.objects o
  where o.bucket_id = 'provider-claim-evidence'
    and split_part(o.name, '/', 1) = v_claim_id::text;
  return v_count < 3;
end;
$$;

revoke all on function public.enforce_provider_claim_evidence_limit() from public, anon, authenticated;
revoke all on function public.claim_evidence_storage_insert_allowed(text) from public, anon, authenticated;
grant execute on function public.claim_evidence_storage_insert_allowed(text) to authenticated;

drop policy provider_claim_evidence_storage_insert on storage.objects;
create policy provider_claim_evidence_storage_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'provider-claim-evidence'
  and public.claim_evidence_storage_insert_allowed(name)
);

create or replace function public.get_admin_claim_evidence(p_claim_id uuid)
returns table (
  id uuid, claim_id uuid, original_filename text, content_type text,
  size_bytes integer, storage_path text, created_at timestamptz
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
  select e.id, e.claim_id, e.original_filename, e.content_type,
    e.size_bytes, e.storage_path, e.created_at
  from public.provider_claim_evidence e
  where e.claim_id = p_claim_id
  order by e.created_at asc;
end;
$$;

revoke all on function public.get_admin_claim_evidence(uuid) from public, anon, authenticated;
grant execute on function public.get_admin_claim_evidence(uuid) to authenticated;
