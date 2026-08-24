-- TASK-039 extends the existing taxonomy domain. It does not create a second
-- taxonomy schema or change public discovery's canonical contract.

create or replace function public.prevent_taxonomy_unsafe_retirement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  references_count integer;
  descendant_count integer := 0;
  successor_status public.taxonomy_status;
  successor_value uuid := new.successor_id;
  has_cycle boolean := false;
begin
  if new.status = 'deprecated' then
    if tg_table_name = 'activity_categories' then
      select count(*) into references_count
      from public.provider_activity_categories
      where activity_category_id = new.id;
      select count(*) into descendant_count
      from public.activity_categories
      where parent_id = new.id and status = 'active';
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
    if descendant_count > 0 then
      raise exception using errcode = '23514',
        message = 'Category has active descendants; archive descendants first.';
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

create or replace function public.admin_rename_activity_category(
  p_category_id uuid,
  p_name_en text,
  p_name_zh text,
  p_expected_updated_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  if p_name_en is null or p_name_zh is null
     or pg_catalog.btrim(p_name_en) = '' or pg_catalog.btrim(p_name_zh) = ''
     or pg_catalog.char_length(pg_catalog.btrim(p_name_en)) > 200
     or pg_catalog.char_length(pg_catalog.btrim(p_name_zh)) > 200 then
    raise exception using errcode = '22023', message = 'Taxonomy labels are invalid.';
  end if;
  perform 1 from public.activity_categories
  where id = p_category_id and status = 'active'
    and updated_at = p_expected_updated_at
  for update;
  if not found then
    raise exception using errcode = '40001', message = 'Taxonomy changed; refresh and retry.';
  end if;
  update public.activity_categories
  set name_en = pg_catalog.btrim(p_name_en),
      name_zh = pg_catalog.btrim(p_name_zh)
  where id = p_category_id;
end;
$$;

create or replace function public.admin_rename_provider_type(
  p_provider_type_id uuid,
  p_name_en text,
  p_name_zh text,
  p_expected_updated_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  if p_name_en is null or p_name_zh is null
     or pg_catalog.btrim(p_name_en) = '' or pg_catalog.btrim(p_name_zh) = ''
     or pg_catalog.char_length(pg_catalog.btrim(p_name_en)) > 200
     or pg_catalog.char_length(pg_catalog.btrim(p_name_zh)) > 200 then
    raise exception using errcode = '22023', message = 'Taxonomy labels are invalid.';
  end if;
  perform 1 from public.provider_types
  where id = p_provider_type_id and status = 'active'
    and updated_at = p_expected_updated_at
  for update;
  if not found then
    raise exception using errcode = '40001', message = 'Taxonomy changed; refresh and retry.';
  end if;
  update public.provider_types
  set name_en = pg_catalog.btrim(p_name_en),
      name_zh = pg_catalog.btrim(p_name_zh)
  where id = p_provider_type_id;
end;
$$;

revoke all on function public.admin_rename_activity_category(uuid, text, text, timestamptz),
  public.admin_rename_provider_type(uuid, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_rename_activity_category(uuid, text, text, timestamptz),
  public.admin_rename_provider_type(uuid, text, text, timestamptz) to authenticated;
