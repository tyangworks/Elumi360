create type public.provider_claim_request_status as enum ('pending', 'withdrawn');

create table public.provider_claim_requests (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  claimant_profile_id uuid not null references public.profiles (id) on delete cascade,
  status public.provider_claim_request_status not null default 'pending',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create unique index provider_claim_requests_one_pending_claim
on public.provider_claim_requests (provider_id, claimant_profile_id)
where status = 'pending';

create function public.set_provider_claim_requests_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create trigger provider_claim_requests_updated_at
before update on public.provider_claim_requests
for each row execute function public.set_provider_claim_requests_updated_at();

revoke all on table public.provider_claim_requests from public, anon, authenticated;
grant select, insert on table public.provider_claim_requests to authenticated;

alter table public.provider_claim_requests enable row level security;

create policy provider_claim_requests_select_own
on public.provider_claim_requests
for select
to authenticated
using ((select auth.uid()) = claimant_profile_id);

create policy provider_claim_requests_insert_own_pending
on public.provider_claim_requests
for insert
to authenticated
with check (
  (select auth.uid()) = claimant_profile_id
  and status = 'pending'
  and exists (
    select 1
    from public.providers
    where id = provider_id
      and status = 'active'
  )
);

revoke all on function public.set_provider_claim_requests_updated_at() from public, anon, authenticated;
