create type public.provider_membership_role as enum ('owner', 'staff');

create type public.provider_membership_status as enum ('active', 'inactive');

create table public.provider_memberships (
  provider_id uuid not null references public.providers (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.provider_membership_role not null,
  status public.provider_membership_status not null default 'active',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  primary key (provider_id, profile_id)
);

create unique index provider_memberships_one_active_owner
on public.provider_memberships (provider_id)
where role = 'owner' and status = 'active';

create function public.set_provider_memberships_updated_at()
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

create trigger provider_memberships_updated_at
before update on public.provider_memberships
for each row execute function public.set_provider_memberships_updated_at();

revoke all on table public.provider_memberships from public, anon, authenticated;
grant select on table public.provider_memberships to authenticated;

alter table public.provider_memberships enable row level security;

create policy provider_memberships_select_own
on public.provider_memberships
for select
to authenticated
using ((select auth.uid()) = profile_id);

revoke all on function public.set_provider_memberships_updated_at() from public, anon, authenticated;
