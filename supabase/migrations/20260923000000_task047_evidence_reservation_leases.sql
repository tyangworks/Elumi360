alter table public.provider_claim_evidence_reservations
  add column if not exists expires_at timestamptz not null
    default (pg_catalog.now() + interval '15 minutes');

create index if not exists provider_claim_evidence_reservations_expiry_idx
  on public.provider_claim_evidence_reservations (claim_id, expires_at);

create or replace function public.reap_claim_evidence_reservations(
  p_claim_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(p_claim_id::text)::bigint
  );

  delete from public.provider_claim_evidence_reservations r
  where r.claim_id = p_claim_id
    and r.expires_at <= pg_catalog.now()
    and exists (
      select 1 from public.provider_claim_evidence e
      where e.claim_id = r.claim_id and e.storage_path = r.storage_path
    );

  delete from public.provider_claim_evidence_reservations r
  where r.claim_id = p_claim_id and r.expires_at <= pg_catalog.now();
end;
$$;

create or replace function public.get_expired_claim_evidence_reservations(
  p_claim_id uuid
)
returns table(storage_path text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.provider_claim_requests c
    where c.id = p_claim_id and c.claimant_profile_id = (select auth.uid())
  ) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;
  return query
  select r.storage_path
  from public.provider_claim_evidence_reservations r
  where r.claim_id = p_claim_id
    and r.expires_at <= pg_catalog.now()
    and not exists (
      select 1 from public.provider_claim_evidence e
      where e.claim_id = r.claim_id and e.storage_path = r.storage_path
    );
end;
$$;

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
  perform public.reap_claim_evidence_reservations(v_claim_id);
  if not exists (
    select 1 from public.provider_claim_requests c
    where c.id = v_claim_id and c.claimant_profile_id = auth.uid()
      and c.status in ('pending','needs_information')
  ) then return false; end if;
  select count(*)::integer into v_count
  from public.provider_claim_evidence e
  where e.claim_id = v_claim_id;
  select v_count + count(*)::integer into v_count
  from public.provider_claim_evidence_reservations r
  where r.claim_id = v_claim_id
    and r.expires_at > pg_catalog.now()
    and not exists (
      select 1 from public.provider_claim_evidence e
      where e.claim_id = r.claim_id and e.storage_path = r.storage_path
    );
  if v_count >= 3 then return false; end if;
  insert into public.provider_claim_evidence_reservations(
    claim_id, claimant_profile_id, storage_path, expires_at
  ) values (
    v_claim_id, auth.uid(), p_name, pg_catalog.now() + interval '15 minutes'
  ) on conflict (storage_path) do nothing;
  return true;
end;
$$;

revoke all on function public.reap_claim_evidence_reservations(uuid)
  from public, anon, authenticated;
revoke all on function public.get_expired_claim_evidence_reservations(uuid)
  from public, anon, authenticated;
grant execute on function public.get_expired_claim_evidence_reservations(uuid)
  to authenticated;
revoke all on function public.claim_evidence_storage_insert_allowed(text)
  from public, anon, authenticated;
grant execute on function public.claim_evidence_storage_insert_allowed(text)
  to authenticated;
