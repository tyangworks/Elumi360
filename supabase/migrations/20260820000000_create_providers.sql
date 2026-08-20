create type public.provider_status as enum ('active', 'inactive');

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  status public.provider_status not null default 'active',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint providers_slug_check check (
    pg_catalog.char_length(slug) between 1 and 120
    and slug = pg_catalog.btrim(slug)
    and slug = pg_catalog.lower(slug)
    and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  constraint providers_name_check check (
    pg_catalog.char_length(name) between 1 and 200
    and name = pg_catalog.btrim(name)
  )
);

create function public.set_providers_updated_at()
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

create trigger providers_updated_at
before update on public.providers
for each row execute function public.set_providers_updated_at();

revoke all on table public.providers from public, anon, authenticated;
grant select on table public.providers to anon, authenticated;

alter table public.providers enable row level security;

create policy providers_select_active
on public.providers
for select
to anon, authenticated
using (status = 'active');

revoke all on function public.set_providers_updated_at() from public, anon, authenticated;
