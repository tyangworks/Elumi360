create table if not exists public.provider_claim_evidence_reservations (
  claim_id uuid not null references public.provider_claim_requests(id) on delete cascade,
  claimant_profile_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text primary key,
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists provider_claim_evidence_reservations_claim_idx
  on public.provider_claim_evidence_reservations(claim_id, created_at);
alter table public.provider_claim_evidence_reservations enable row level security;
revoke all on table public.provider_claim_evidence_reservations from public, anon, authenticated;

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
  perform pg_advisory_xact_lock(pg_catalog.hashtext(v_claim_id::text)::bigint);
  if not exists (
    select 1 from public.provider_claim_requests c
    where c.id = v_claim_id
      and c.claimant_profile_id = auth.uid()
      and c.status in ('pending','needs_information')
  ) then return false; end if;
  select count(*)::integer into v_count
  from public.provider_claim_evidence_reservations r
  where r.claim_id = v_claim_id;
  select v_count + count(*)::integer into v_count
  from storage.objects o
  where o.bucket_id = 'provider-claim-evidence'
    and split_part(o.name, '/', 1) = v_claim_id::text
    and not exists (
      select 1 from public.provider_claim_evidence_reservations r
      where r.storage_path = o.name
    );
  if v_count >= 3 then return false; end if;
  insert into public.provider_claim_evidence_reservations(
    claim_id, claimant_profile_id, storage_path
  ) values (v_claim_id, auth.uid(), p_name)
  on conflict (storage_path) do nothing;
  return true;
end;
$$;

create or replace function public.enforce_claim_evidence_storage_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim_id uuid;
  v_count integer;
begin
  if new.bucket_id <> 'provider-claim-evidence' then return new; end if;
  if split_part(new.name, '/', 1) !~
    '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  then
    raise exception using errcode = 'check_violation', message = 'Claim evidence path is invalid.';
  end if;
  v_claim_id := split_part(new.name, '/', 1)::uuid;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(v_claim_id::text)::bigint
  );
  select count(*)::integer into v_count
  from storage.objects o
  where o.bucket_id = 'provider-claim-evidence'
    and split_part(o.name, '/', 1) = v_claim_id::text;
  if v_count >= 3 then
    raise exception using errcode = 'check_violation',
      message = 'A claim may contain at most three evidence files.';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_claim_evidence_storage_limit()
  from public, anon, authenticated;
drop trigger if exists provider_claim_evidence_storage_limit on storage.objects;
create trigger provider_claim_evidence_storage_limit
before insert on storage.objects
for each row execute function public.enforce_claim_evidence_storage_limit();

create or replace function public.cleanup_provider_claim_evidence(
  p_claim_id uuid,
  p_storage_path text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted boolean;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(p_claim_id::text)::bigint
  );
  if not exists (
    select 1 from public.provider_claim_requests c
    where c.id = p_claim_id and c.claimant_profile_id = (select auth.uid())
  ) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;
  delete from public.provider_claim_evidence
  where claim_id = p_claim_id
    and claimant_profile_id = (select auth.uid())
    and storage_path = p_storage_path;
  v_deleted := found;
  delete from public.provider_claim_evidence_reservations
  where claim_id = p_claim_id and storage_path = p_storage_path;
  return v_deleted;
end;
$$;

revoke all on function public.claim_evidence_storage_insert_allowed(text)
  from public, anon, authenticated;
grant execute on function public.claim_evidence_storage_insert_allowed(text)
  to authenticated;
revoke all on function public.cleanup_provider_claim_evidence(uuid, text)
  from public, anon, authenticated;
grant execute on function public.cleanup_provider_claim_evidence(uuid, text)
  to authenticated;

revoke delete on table public.provider_claim_evidence from authenticated;
drop policy if exists provider_claim_evidence_storage_delete on storage.objects;
create policy provider_claim_evidence_storage_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'provider-claim-evidence'
  and owner_id = (select auth.uid())::text
  and not exists (
    select 1 from public.provider_claim_evidence e
    where e.storage_path = name
  )
);
