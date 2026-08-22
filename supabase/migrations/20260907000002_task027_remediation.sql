create or replace function public.admin_apply_activity_category_match(p_category_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare matched integer := 0;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  insert into public.provider_activity_categories(provider_id, activity_category_id)
  select r.provider_id, c.id
  from public.provider_taxonomy_legacy_review r
  join public.activity_categories c on c.id = p_category_id and c.status = 'active'
  where r.source_field = 'category'
    and (r.normalized_value in (c.code, c.slug, pg_catalog.lower(c.name_en), pg_catalog.lower(c.name_zh))
      or exists (select 1 from public.taxonomy_aliases a where a.activity_category_id = c.id and a.normalized_alias = r.normalized_value))
  on conflict do nothing;
  get diagnostics matched = row_count;
  delete from public.provider_taxonomy_legacy_review r
  using public.activity_categories c
  where c.id = p_category_id and c.status = 'active'
    and r.source_field = 'category'
    and (r.normalized_value in (c.code, c.slug, pg_catalog.lower(c.name_en), pg_catalog.lower(c.name_zh))
      or exists (select 1 from public.taxonomy_aliases a where a.activity_category_id = c.id and a.normalized_alias = r.normalized_value));
  return matched;
end;
$$;

create function public.admin_apply_provider_type_match(p_provider_type_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare matched integer := 0;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  insert into public.provider_provider_types(provider_id, provider_type_id)
  select r.provider_id, t.id
  from public.provider_taxonomy_legacy_review r
  join public.provider_types t on t.id = p_provider_type_id and t.status = 'active'
  where r.source_field = 'activity_type'
    and (r.normalized_value in (t.code, t.slug, pg_catalog.lower(t.name_en), pg_catalog.lower(t.name_zh))
      or exists (select 1 from public.taxonomy_aliases a where a.provider_type_id = t.id and a.normalized_alias = r.normalized_value))
  on conflict do nothing;
  get diagnostics matched = row_count;
  delete from public.provider_taxonomy_legacy_review r
  using public.provider_types t
  where t.id = p_provider_type_id and t.status = 'active'
    and r.source_field = 'activity_type'
    and (r.normalized_value in (t.code, t.slug, pg_catalog.lower(t.name_en), pg_catalog.lower(t.name_zh))
      or exists (select 1 from public.taxonomy_aliases a where a.provider_type_id = t.id and a.normalized_alias = r.normalized_value));
  return matched;
end;
$$;

create or replace function public.admin_merge_activity_category(p_source_id uuid, p_successor_id uuid, p_expected_updated_at timestamptz)
returns integer language plpgsql security definer set search_path = '' as $$
declare moved integer := 0;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Taxonomy authorization denied.'; end if;
  if p_source_id = p_successor_id or not exists (select 1 from public.activity_categories where id = p_source_id and status = 'active' and updated_at = p_expected_updated_at) or not exists (select 1 from public.activity_categories where id = p_successor_id and status = 'active') then
    raise exception using errcode = '23514', message = 'Merge requires distinct active Activity Categories.';
  end if;
  insert into public.provider_activity_categories(provider_id, activity_category_id)
  select provider_id, p_successor_id from public.provider_activity_categories where activity_category_id = p_source_id on conflict do nothing;
  get diagnostics moved = row_count;
  delete from public.provider_activity_categories where activity_category_id = p_source_id;
  update public.taxonomy_aliases a set activity_category_id = p_successor_id
  where a.activity_category_id = p_source_id and not exists (select 1 from public.taxonomy_aliases target where target.activity_category_id = p_successor_id and target.normalized_alias = a.normalized_alias);
  delete from public.taxonomy_aliases a where a.activity_category_id = p_source_id;
  update public.activity_categories set status = 'deprecated', successor_id = p_successor_id where id = p_source_id;
  return moved;
end;
$$;

create or replace function public.admin_merge_provider_type(p_source_id uuid, p_successor_id uuid, p_expected_updated_at timestamptz)
returns integer language plpgsql security definer set search_path = '' as $$
declare moved integer := 0;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Taxonomy authorization denied.'; end if;
  if p_source_id = p_successor_id or not exists (select 1 from public.provider_types where id = p_source_id and status = 'active' and updated_at = p_expected_updated_at) or not exists (select 1 from public.provider_types where id = p_successor_id and status = 'active') then
    raise exception using errcode = '23514', message = 'Merge requires distinct active Provider Types.';
  end if;
  insert into public.provider_provider_types(provider_id, provider_type_id)
  select provider_id, p_successor_id from public.provider_provider_types where provider_type_id = p_source_id on conflict do nothing;
  get diagnostics moved = row_count;
  delete from public.provider_provider_types where provider_type_id = p_source_id;
  update public.taxonomy_aliases a set provider_type_id = p_successor_id
  where a.provider_type_id = p_source_id and not exists (select 1 from public.taxonomy_aliases target where target.provider_type_id = p_successor_id and target.normalized_alias = a.normalized_alias);
  delete from public.taxonomy_aliases a where a.provider_type_id = p_source_id;
  update public.provider_types set status = 'deprecated', successor_id = p_successor_id where id = p_source_id;
  return moved;
end;
$$;

revoke all on function public.admin_apply_activity_category_match(uuid), public.admin_apply_provider_type_match(uuid), public.admin_merge_activity_category(uuid, uuid, timestamptz), public.admin_merge_provider_type(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_apply_activity_category_match(uuid), public.admin_apply_provider_type_match(uuid), public.admin_merge_activity_category(uuid, uuid, timestamptz), public.admin_merge_provider_type(uuid, uuid, timestamptz) to authenticated;
