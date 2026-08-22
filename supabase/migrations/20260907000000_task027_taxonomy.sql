create type public.taxonomy_status as enum ('active', 'deprecated');

create table public.provider_types (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  slug text not null,
  name_en text not null,
  name_zh text not null,
  status public.taxonomy_status not null default 'active',
  successor_id uuid references public.provider_types(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint provider_types_code_check check (code = pg_catalog.lower(pg_catalog.btrim(code)) and code ~ '^[a-z0-9]+(?:_[a-z0-9]+)*$' and pg_catalog.char_length(code) between 1 and 80),
  constraint provider_types_slug_check check (slug = pg_catalog.lower(pg_catalog.btrim(slug)) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and pg_catalog.char_length(slug) between 1 and 120),
  constraint provider_types_name_en_check check (pg_catalog.char_length(name_en) between 1 and 200 and name_en = pg_catalog.btrim(name_en)),
  constraint provider_types_name_zh_check check (pg_catalog.char_length(name_zh) between 1 and 200 and name_zh = pg_catalog.btrim(name_zh)),
  constraint provider_types_successor_check check (successor_id is null or successor_id <> id)
);

create table public.activity_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  slug text not null,
  name_en text not null,
  name_zh text not null,
  parent_id uuid references public.activity_categories(id) on delete restrict,
  sort_order integer not null default 0,
  status public.taxonomy_status not null default 'active',
  successor_id uuid references public.activity_categories(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint activity_categories_code_check check (code = pg_catalog.lower(pg_catalog.btrim(code)) and code ~ '^[a-z0-9]+(?:_[a-z0-9]+)*$' and pg_catalog.char_length(code) between 1 and 80),
  constraint activity_categories_slug_check check (slug = pg_catalog.lower(pg_catalog.btrim(slug)) and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and pg_catalog.char_length(slug) between 1 and 120),
  constraint activity_categories_name_en_check check (pg_catalog.char_length(name_en) between 1 and 200 and name_en = pg_catalog.btrim(name_en)),
  constraint activity_categories_name_zh_check check (pg_catalog.char_length(name_zh) between 1 and 200 and name_zh = pg_catalog.btrim(name_zh)),
  constraint activity_categories_sort_order_check check (sort_order between -100000 and 100000),
  constraint activity_categories_parent_check check (parent_id is null or parent_id <> id),
  constraint activity_categories_successor_check check (successor_id is null or successor_id <> id)
);

create unique index provider_types_code_unique on public.provider_types (code);
create unique index provider_types_slug_unique on public.provider_types (slug);
create unique index activity_categories_code_unique on public.activity_categories (code);
create unique index activity_categories_slug_unique on public.activity_categories (slug);
create index activity_categories_parent_sort on public.activity_categories (parent_id, sort_order, slug);

create table public.taxonomy_aliases (
  id uuid primary key default gen_random_uuid(),
  alias text not null,
  normalized_alias text generated always as (pg_catalog.lower(pg_catalog.btrim(alias))) stored,
  provider_type_id uuid references public.provider_types(id) on delete restrict,
  activity_category_id uuid references public.activity_categories(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  constraint taxonomy_aliases_alias_check check (pg_catalog.char_length(alias) between 1 and 200 and alias = pg_catalog.btrim(alias)),
  constraint taxonomy_aliases_one_target_check check (((provider_type_id is not null)::integer + (activity_category_id is not null)::integer) = 1)
);

create unique index taxonomy_aliases_provider_unique on public.taxonomy_aliases (provider_type_id, normalized_alias) where provider_type_id is not null;
create unique index taxonomy_aliases_category_unique on public.taxonomy_aliases (activity_category_id, normalized_alias) where activity_category_id is not null;

create table public.provider_provider_types (
  provider_id uuid not null references public.providers(id) on delete cascade,
  provider_type_id uuid not null references public.provider_types(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (provider_id, provider_type_id)
);

create table public.provider_activity_categories (
  provider_id uuid not null references public.providers(id) on delete cascade,
  activity_category_id uuid not null references public.activity_categories(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (provider_id, activity_category_id)
);

create table public.provider_taxonomy_legacy_review (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  source_field text not null,
  raw_value text not null,
  normalized_value text not null,
  reason text not null default 'no_exact_canonical_match',
  created_at timestamptz not null default pg_catalog.now(),
  constraint provider_taxonomy_legacy_review_field_check check (source_field in ('category', 'activity_type')),
  constraint provider_taxonomy_legacy_review_value_check check (pg_catalog.char_length(raw_value) between 1 and 200 and pg_catalog.char_length(normalized_value) between 1 and 200)
);

create unique index provider_taxonomy_legacy_review_unique on public.provider_taxonomy_legacy_review (provider_id, source_field, normalized_value);

create function public.set_taxonomy_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create trigger provider_types_updated_at before update on public.provider_types for each row execute function public.set_taxonomy_updated_at();
create trigger activity_categories_updated_at before update on public.activity_categories for each row execute function public.set_taxonomy_updated_at();

create function public.prevent_activity_category_cycle()
returns trigger language plpgsql set search_path = '' as $$
declare
  has_cycle boolean;
begin
  if new.parent_id is null then return new; end if;
  with recursive ancestors(id, path) as (
    select new.parent_id, array[new.parent_id]::uuid[]
    union all
    select c.parent_id, a.path || c.parent_id
    from ancestors a
    join public.activity_categories c on c.id = a.id
    where c.parent_id is not null and not c.parent_id = any(a.path)
  )
  select exists(select 1 from ancestors where id = new.id) into has_cycle;
  if has_cycle then raise exception using errcode = '23514', message = 'Activity category hierarchy cycle denied.'; end if;
  return new;
end;
$$;

create trigger activity_categories_cycle_guard before insert or update of parent_id on public.activity_categories for each row execute function public.prevent_activity_category_cycle();

create function public.prevent_taxonomy_unsafe_retirement()
returns trigger language plpgsql set search_path = '' as $$
declare references_count integer;
begin
  if new.status = 'deprecated' and old.status <> 'deprecated' then
    if tg_table_name = 'activity_categories' then
      select count(*) into references_count from public.provider_activity_categories where activity_category_id = new.id;
    else
      select count(*) into references_count from public.provider_provider_types where provider_type_id = new.id;
    end if;
    if references_count > 0 and new.successor_id is null then
      raise exception using errcode = '23514', message = 'Referenced taxonomy requires a successor before deprecation.';
    end if;
    if new.successor_id is not null and new.successor_id = new.id then
      raise exception using errcode = '23514', message = 'Taxonomy successor cannot reference itself.';
    end if;
  end if;
  return new;
end;
$$;

create trigger provider_types_retirement_guard before update of status, successor_id on public.provider_types for each row execute function public.prevent_taxonomy_unsafe_retirement();
create trigger activity_categories_retirement_guard before update of status, successor_id on public.activity_categories for each row execute function public.prevent_taxonomy_unsafe_retirement();

insert into public.provider_taxonomy_legacy_review (provider_id, source_field, raw_value, normalized_value)
select id, 'category', category, pg_catalog.lower(pg_catalog.btrim(category))
from public.providers
where category is not null and pg_catalog.btrim(category) <> '';

insert into public.provider_taxonomy_legacy_review (provider_id, source_field, raw_value, normalized_value)
select p.id, 'activity_type', activity_type, pg_catalog.lower(pg_catalog.btrim(activity_type))
from public.providers p
cross join lateral unnest(coalesce(p.activity_types, '{}'::text[])) as activity_type
where pg_catalog.btrim(activity_type) <> '';

alter table public.provider_types enable row level security;
alter table public.activity_categories enable row level security;
alter table public.taxonomy_aliases enable row level security;
alter table public.provider_provider_types enable row level security;
alter table public.provider_activity_categories enable row level security;
alter table public.provider_taxonomy_legacy_review enable row level security;

create policy provider_types_public_active_read on public.provider_types for select to anon, authenticated using (status = 'active');
create policy activity_categories_public_active_read on public.activity_categories for select to anon, authenticated using (status = 'active');
create policy taxonomy_aliases_public_active_read on public.taxonomy_aliases for select to anon, authenticated using (
  (provider_type_id is not null and exists (select 1 from public.provider_types t where t.id = provider_type_id and t.status = 'active'))
  or (activity_category_id is not null and exists (select 1 from public.activity_categories c where c.id = activity_category_id and c.status = 'active'))
);
create policy provider_provider_types_public_active_read on public.provider_provider_types for select to anon, authenticated using (
  exists (select 1 from public.providers p where p.id = provider_id and p.status = 'active')
  and exists (select 1 from public.provider_types t where t.id = provider_type_id and t.status = 'active')
);
create policy provider_activity_categories_public_active_read on public.provider_activity_categories for select to anon, authenticated using (
  exists (select 1 from public.providers p where p.id = provider_id and p.status = 'active')
  and exists (select 1 from public.activity_categories c where c.id = activity_category_id and c.status = 'active')
);

create policy provider_types_admin_manage on public.provider_types for all to authenticated using (public.has_platform_role('admin'::public.platform_role)) with check (public.has_platform_role('admin'::public.platform_role));
create policy activity_categories_admin_manage on public.activity_categories for all to authenticated using (public.has_platform_role('admin'::public.platform_role)) with check (public.has_platform_role('admin'::public.platform_role));
create policy taxonomy_aliases_admin_manage on public.taxonomy_aliases for all to authenticated using (public.has_platform_role('admin'::public.platform_role)) with check (public.has_platform_role('admin'::public.platform_role));
create policy provider_taxonomy_legacy_review_admin_read on public.provider_taxonomy_legacy_review for select to authenticated using (public.has_platform_role('admin'::public.platform_role));

revoke all on public.provider_types, public.activity_categories, public.taxonomy_aliases, public.provider_provider_types, public.provider_activity_categories, public.provider_taxonomy_legacy_review from public;
grant select on public.provider_types, public.activity_categories, public.taxonomy_aliases, public.provider_provider_types, public.provider_activity_categories to anon, authenticated;
grant select on public.provider_taxonomy_legacy_review to authenticated;
grant insert, update, delete on public.provider_types, public.activity_categories, public.taxonomy_aliases to authenticated;
revoke all on function public.set_taxonomy_updated_at(), public.prevent_activity_category_cycle(), public.prevent_taxonomy_unsafe_retirement() from public, anon, authenticated;
