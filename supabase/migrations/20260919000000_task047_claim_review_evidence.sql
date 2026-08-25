alter table public.provider_claim_requests
  add column if not exists relationship_declaration text not null default '',
  add column if not exists applicant_note text,
  add column if not exists internal_note text,
  add column if not exists decision_reason text,
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

alter table public.provider_claim_requests
  add constraint provider_claim_requests_relationship_declaration_check
  check (pg_catalog.char_length(pg_catalog.btrim(relationship_declaration)) between 10 and 2000);

create table public.provider_claim_evidence (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.provider_claim_requests(id) on delete cascade,
  claimant_profile_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null,
  content_type text not null check (content_type in ('application/pdf','image/jpeg','image/png')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default pg_catalog.now()
);

create index provider_claim_evidence_claim_idx on public.provider_claim_evidence(claim_id, created_at);
alter table public.provider_claim_evidence enable row level security;
revoke all on table public.provider_claim_evidence from public, anon, authenticated;
grant select, insert on public.provider_claim_evidence to authenticated;

create policy provider_claim_evidence_select_own
on public.provider_claim_evidence for select to authenticated
using ((select auth.uid()) = claimant_profile_id);

create policy provider_claim_evidence_insert_own
on public.provider_claim_evidence for insert to authenticated
with check (
  (select auth.uid()) = claimant_profile_id
  and exists (
    select 1 from public.provider_claim_requests c
    where c.id = claim_id and c.claimant_profile_id = (select auth.uid())
      and c.status in ('pending','needs_information')
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('provider-claim-evidence', 'provider-claim-evidence', false, 5242880,
  array['application/pdf','image/jpeg','image/png']::text[])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

create policy provider_claim_evidence_storage_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'provider-claim-evidence'
  and (storage.foldername(name))[1] in (
    select c.id::text from public.provider_claim_requests c
    where c.claimant_profile_id = (select auth.uid())
      and c.status in ('pending','needs_information')
  )
);

create policy provider_claim_evidence_storage_select
on storage.objects for select to authenticated
using (
  bucket_id = 'provider-claim-evidence'
  and (
    owner_id = (select auth.uid())::text
    or public.has_platform_role('admin'::public.platform_role)
  )
);

drop function if exists public.get_admin_claim_requests();
create function public.get_admin_claim_requests()
returns table (
  id uuid, provider_id uuid, claimant_profile_id uuid,
  status public.provider_claim_request_status, relationship_declaration text,
  applicant_note text, internal_note text, decision_reason text,
  reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz, updated_at timestamptz
)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;
  return query select c.id, c.provider_id, c.claimant_profile_id, c.status,
    c.relationship_declaration, c.applicant_note, c.internal_note, c.decision_reason,
    c.reviewed_by, c.reviewed_at, c.created_at, c.updated_at
  from public.provider_claim_requests c
  where c.status in ('pending','under_review','needs_information')
  order by c.created_at asc;
end; $$;

revoke all on function public.get_admin_claim_requests() from public, anon, authenticated;
grant execute on function public.get_admin_claim_requests() to authenticated;

drop function if exists public.review_provider_claim_request(uuid, text);
create function public.review_provider_claim_request(p_claim_id uuid, p_decision text, p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_claim record; v_decision text := pg_catalog.lower(pg_catalog.btrim(p_decision));
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;
  if v_decision not in ('under_review','needs_information','approve','reject') then
    raise exception using errcode = 'P0001', message = 'Claim decision is invalid.';
  end if;
  select * into v_claim from public.provider_claim_requests where id = p_claim_id for update;
  if not found or v_claim.status not in ('pending','under_review','needs_information') then
    raise exception using errcode = 'P0001', message = 'Claim request is not reviewable.';
  end if;
  update public.provider_claim_requests set
    status = case v_decision when 'under_review' then 'under_review'::public.provider_claim_request_status
      when 'needs_information' then 'needs_information'::public.provider_claim_request_status
      when 'approve' then 'approved'::public.provider_claim_request_status
      else 'rejected'::public.provider_claim_request_status end,
    internal_note = case when v_decision in ('needs_information','under_review') then nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_reason,'')),2000),'') else internal_note end,
    decision_reason = case when v_decision in ('approve','reject') then nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_reason,'')),2000),'') else decision_reason end,
    reviewed_by = (select auth.uid()), reviewed_at = case when v_decision in ('approve','reject') then pg_catalog.now() else reviewed_at end
  where id = v_claim.id;
  if v_decision = 'approve' then
    insert into public.provider_memberships(provider_id, profile_id, role, status)
    values (v_claim.provider_id, v_claim.claimant_profile_id, 'owner', 'active')
    on conflict (provider_id, profile_id) do update set role = 'owner', status = 'active';
  end if;
  return v_claim.id;
end; $$;

revoke all on function public.review_provider_claim_request(uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_provider_claim_request(uuid, text, text) to authenticated;
