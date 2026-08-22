-- TASK-027 stabilization: make governed merges atomic and keep aliases private.

create or replace function public.admin_merge_activity_category(
  p_source_id uuid,
  p_successor_id uuid,
  p_expected_updated_at timestamptz
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_status public.taxonomy_status;
  source_updated_at timestamptz;
  successor_status public.taxonomy_status;
  moved integer := 0;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  if p_source_id is null or p_successor_id is null or p_source_id = p_successor_id then
    raise exception using errcode = '23514', message = 'Merge requires distinct Activity Categories.';
  end if;

  -- Lock both canonical rows in a deterministic order. Every merge touching
  -- either row therefore serializes before any relationship is moved.
  perform 1
  from public.activity_categories
  where id in (p_source_id, p_successor_id)
  order by id
  for update;

  select status, updated_at into source_status, source_updated_at
  from public.activity_categories where id = p_source_id;
  select status into successor_status
  from public.activity_categories where id = p_successor_id;

  if source_status is distinct from 'active'::public.taxonomy_status
     or source_updated_at is distinct from p_expected_updated_at
     or successor_status is distinct from 'active'::public.taxonomy_status then
    raise exception using errcode = '40001', message = 'Taxonomy merge conflict; refresh and retry.';
  end if;

  insert into public.provider_activity_categories(provider_id, activity_category_id)
  select provider_id, p_successor_id
  from public.provider_activity_categories
  where activity_category_id = p_source_id
  on conflict do nothing;
  get diagnostics moved = row_count;
  delete from public.provider_activity_categories
  where activity_category_id = p_source_id;

  -- Preserve matching aids on the active successor and drop only duplicates.
  delete from public.taxonomy_aliases source_alias
  where source_alias.activity_category_id = p_source_id
    and exists (
      select 1 from public.taxonomy_aliases successor_alias
      where successor_alias.activity_category_id = p_successor_id
        and successor_alias.normalized_alias = source_alias.normalized_alias
    );
  update public.taxonomy_aliases
  set activity_category_id = p_successor_id
  where activity_category_id = p_source_id;

  update public.activity_categories
  set status = 'deprecated', successor_id = p_successor_id
  where id = p_source_id;
  return moved;
end;
$$;

create or replace function public.admin_merge_provider_type(
  p_source_id uuid,
  p_successor_id uuid,
  p_expected_updated_at timestamptz
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_status public.taxonomy_status;
  source_updated_at timestamptz;
  successor_status public.taxonomy_status;
  moved integer := 0;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  if p_source_id is null or p_successor_id is null or p_source_id = p_successor_id then
    raise exception using errcode = '23514', message = 'Merge requires distinct Provider Types.';
  end if;

  perform 1
  from public.provider_types
  where id in (p_source_id, p_successor_id)
  order by id
  for update;

  select status, updated_at into source_status, source_updated_at
  from public.provider_types where id = p_source_id;
  select status into successor_status
  from public.provider_types where id = p_successor_id;

  if source_status is distinct from 'active'::public.taxonomy_status
     or source_updated_at is distinct from p_expected_updated_at
     or successor_status is distinct from 'active'::public.taxonomy_status then
    raise exception using errcode = '40001', message = 'Taxonomy merge conflict; refresh and retry.';
  end if;

  insert into public.provider_provider_types(provider_id, provider_type_id)
  select provider_id, p_successor_id
  from public.provider_provider_types
  where provider_type_id = p_source_id
  on conflict do nothing;
  get diagnostics moved = row_count;
  delete from public.provider_provider_types
  where provider_type_id = p_source_id;

  delete from public.taxonomy_aliases source_alias
  where source_alias.provider_type_id = p_source_id
    and exists (
      select 1 from public.taxonomy_aliases successor_alias
      where successor_alias.provider_type_id = p_successor_id
        and successor_alias.normalized_alias = source_alias.normalized_alias
    );
  update public.taxonomy_aliases
  set provider_type_id = p_successor_id
  where provider_type_id = p_source_id;

  update public.provider_types
  set status = 'deprecated', successor_id = p_successor_id
  where id = p_source_id;
  return moved;
end;
$$;

-- Aliases are matching/governance metadata, not public taxonomy identity.
drop policy if exists taxonomy_aliases_public_active_read on public.taxonomy_aliases;
revoke select on public.taxonomy_aliases from anon;
grant select on public.taxonomy_aliases to authenticated;

-- Canonical lifecycle changes must go through the atomic SECURITY DEFINER
-- merge operation; direct client updates/deletes are not an Admin workflow.
revoke update, delete on public.provider_types, public.activity_categories from authenticated;
revoke update, delete on public.taxonomy_aliases from authenticated;

create or replace function public.prevent_taxonomy_unsafe_retirement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  references_count integer;
  successor_status public.taxonomy_status;
  successor_value uuid := new.successor_id;
  has_cycle boolean := false;
begin
  if new.status = 'deprecated' then
    if tg_table_name = 'activity_categories' then
      select count(*) into references_count
      from public.provider_activity_categories
      where activity_category_id = new.id;
      if successor_value is not null then
        select c.status into successor_status
        from public.activity_categories c
        where c.id = successor_value;
        with recursive chain(id, path) as (
          select successor_value, array[successor_value]::uuid[]
          union all
          select c.successor_id, chain.path || c.successor_id
          from chain
          join public.activity_categories c on c.id = chain.id
          where c.successor_id is not null
            and not c.successor_id = any(chain.path)
        )
        select exists(select 1 from chain where id = new.id) into has_cycle;
      end if;
    else
      select count(*) into references_count
      from public.provider_provider_types
      where provider_type_id = new.id;
      if successor_value is not null then
        select t.status into successor_status
        from public.provider_types t
        where t.id = successor_value;
        with recursive chain(id, path) as (
          select successor_value, array[successor_value]::uuid[]
          union all
          select t.successor_id, chain.path || t.successor_id
          from chain
          join public.provider_types t on t.id = chain.id
          where t.successor_id is not null
            and not t.successor_id = any(chain.path)
        )
        select exists(select 1 from chain where id = new.id) into has_cycle;
      end if;
    end if;
    if successor_value is not null
       and successor_status is distinct from 'active'::public.taxonomy_status then
      raise exception using errcode = '23514',
        message = 'A deprecated taxonomy item must merge into an active successor.';
    end if;
    if has_cycle then
      raise exception using errcode = '23514', message = 'Taxonomy successor cycle denied.';
    end if;
    if references_count > 0 and successor_value is null then
      raise exception using errcode = '23514',
        message = 'Referenced taxonomy requires an active successor before deprecation.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.admin_merge_activity_category(uuid, uuid, timestamptz), public.admin_merge_provider_type(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_merge_activity_category(uuid, uuid, timestamptz), public.admin_merge_provider_type(uuid, uuid, timestamptz) to authenticated;
