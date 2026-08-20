create type public.platform_role as enum ('admin');

create table public.platform_role_assignments (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.platform_role not null,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (profile_id, role)
);

revoke all on table public.platform_role_assignments from public, anon, authenticated;
grant select on table public.platform_role_assignments to authenticated;

alter table public.platform_role_assignments enable row level security;

create policy platform_role_assignments_select_own
on public.platform_role_assignments
for select
to authenticated
using ((select auth.uid()) = profile_id);

create function public.has_platform_role(p_role public.platform_role)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_role_assignments
    where profile_id = (select auth.uid())
      and role = p_role
  );
$$;

revoke all on function public.has_platform_role(public.platform_role) from public, anon, authenticated;
grant execute on function public.has_platform_role(public.platform_role) to authenticated;
