create function public.prevent_taxonomy_identity_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.code <> old.code or new.slug <> old.slug then
    raise exception using errcode = '23514', message = 'Canonical taxonomy code and slug are immutable.';
  end if;
  return new;
end;
$$;

create trigger provider_types_identity_guard before update of code, slug on public.provider_types for each row execute function public.prevent_taxonomy_identity_change();
create trigger activity_categories_identity_guard before update of code, slug on public.activity_categories for each row execute function public.prevent_taxonomy_identity_change();

create function public.prevent_taxonomy_delete()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = '23503', message = 'Canonical taxonomy deletion is forbidden; deprecate or merge it instead.';
end;
$$;

create trigger provider_types_no_delete before delete on public.provider_types for each row execute function public.prevent_taxonomy_delete();
create trigger activity_categories_no_delete before delete on public.activity_categories for each row execute function public.prevent_taxonomy_delete();

create or replace function public.prevent_taxonomy_unsafe_retirement()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  references_count integer;
  successor_status public.taxonomy_status;
  successor_id uuid := new.successor_id;
  has_cycle boolean := false;
begin
  if new.status = 'deprecated' then
    if tg_table_name = 'activity_categories' then
      select count(*) into references_count from public.provider_activity_categories where activity_category_id = new.id;
      if successor_id is not null then
        select status into successor_status from public.activity_categories where id = successor_id;
        if successor_status is distinct from 'active'::public.taxonomy_status then
          raise exception using errcode = '23514', message = 'A deprecated taxonomy item must merge into an active successor.';
        end if;
        with recursive chain(id, path) as (
          select successor_id, array[successor_id]::uuid[]
          union all
          select c.successor_id, chain.path || c.successor_id
          from chain join public.activity_categories c on c.id = chain.id
          where c.successor_id is not null and not c.successor_id = any(chain.path)
        ) select exists(select 1 from chain where id = new.id) into has_cycle;
      end if;
    else
      select count(*) into references_count from public.provider_provider_types where provider_type_id = new.id;
      if successor_id is not null then
        select status into successor_status from public.provider_types where id = successor_id;
        if successor_status is distinct from 'active'::public.taxonomy_status then
          raise exception using errcode = '23514', message = 'A deprecated taxonomy item must merge into an active successor.';
        end if;
        with recursive chain(id, path) as (
          select successor_id, array[successor_id]::uuid[]
          union all
          select t.successor_id, chain.path || t.successor_id
          from chain join public.provider_types t on t.id = chain.id
          where t.successor_id is not null and not t.successor_id = any(chain.path)
        ) select exists(select 1 from chain where id = new.id) into has_cycle;
      end if;
    end if;
    if has_cycle then raise exception using errcode = '23514', message = 'Taxonomy successor cycle denied.'; end if;
    if references_count > 0 and successor_id is null then
      raise exception using errcode = '23514', message = 'Referenced taxonomy requires an active successor before deprecation.';
    end if;
  end if;
  return new;
end;
$$;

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
  where r.source_field in ('category', 'activity_type')
    and (r.normalized_value in (c.code, c.slug, pg_catalog.lower(c.name_en), pg_catalog.lower(c.name_zh))
      or exists (select 1 from public.taxonomy_aliases a where a.activity_category_id = c.id and a.normalized_alias = r.normalized_value))
  on conflict do nothing;
  get diagnostics matched = row_count;
  delete from public.provider_taxonomy_legacy_review r
  using public.activity_categories c
  where c.id = p_category_id and c.status = 'active'
    and r.source_field in ('category', 'activity_type')
    and (r.normalized_value in (c.code, c.slug, pg_catalog.lower(c.name_en), pg_catalog.lower(c.name_zh))
      or exists (select 1 from public.taxonomy_aliases a where a.activity_category_id = c.id and a.normalized_alias = r.normalized_value));
  return matched;
end;
$$;

create or replace function public.admin_assign_provider_taxonomy(
  p_provider_id uuid,
  p_provider_type_ids uuid[] default '{}',
  p_activity_category_ids uuid[] default '{}'
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Taxonomy authorization denied.';
  end if;
  if not exists (select 1 from public.providers where id = p_provider_id) then
    raise exception using errcode = '22023', message = 'Provider not found.';
  end if;
  if exists (select 1 from public.provider_types where id = any(coalesce(p_provider_type_ids, '{}')) and status <> 'active')
     or exists (select 1 from public.activity_categories where id = any(coalesce(p_activity_category_ids, '{}')) and status <> 'active') then
    raise exception using errcode = '23514', message = 'Deprecated taxonomy cannot receive a new assignment.';
  end if;
  delete from public.provider_provider_types where provider_id = p_provider_id;
  delete from public.provider_activity_categories where provider_id = p_provider_id;
  insert into public.provider_provider_types(provider_id, provider_type_id) select p_provider_id, id from unnest(coalesce(p_provider_type_ids, '{}')) id;
  insert into public.provider_activity_categories(provider_id, activity_category_id) select p_provider_id, id from unnest(coalesce(p_activity_category_ids, '{}')) id;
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
  update public.provider_types set status = 'deprecated', successor_id = p_successor_id where id = p_source_id;
  return moved;
end;
$$;

revoke all on function public.admin_apply_activity_category_match(uuid), public.admin_assign_provider_taxonomy(uuid, uuid[], uuid[]), public.admin_merge_activity_category(uuid, uuid, timestamptz), public.admin_merge_provider_type(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_apply_activity_category_match(uuid), public.admin_assign_provider_taxonomy(uuid, uuid[], uuid[]), public.admin_merge_activity_category(uuid, uuid, timestamptz), public.admin_merge_provider_type(uuid, uuid, timestamptz) to authenticated;

create function public.get_public_providers_for_activity_category(p_slug text)
returns table (id uuid, slug text, name text, name_zh text, description text, description_zh text, locality text, website_url text)
language sql stable security invoker set search_path = '' as $$
select p.id, p.slug, p.name, p.name_zh, p.description, p.description_zh, p.locality, p.website_url
from public.providers p
join public.provider_activity_categories pac on pac.provider_id = p.id
join public.activity_categories c on c.id = pac.activity_category_id
where p.status = 'active'::public.provider_status and c.status = 'active'::public.taxonomy_status
  and c.slug = lower(btrim(coalesce(p_slug, '')))
order by lower(p.name), lower(p.slug), p.id;
$$;
revoke all on function public.get_public_providers_for_activity_category(text) from public, anon, authenticated;
grant execute on function public.get_public_providers_for_activity_category(text) to anon, authenticated;

create policy provider_provider_types_admin_read on public.provider_provider_types for select to authenticated using (public.has_platform_role('admin'::public.platform_role));
create policy provider_activity_categories_admin_read on public.provider_activity_categories for select to authenticated using (public.has_platform_role('admin'::public.platform_role));

drop function public.search_public_providers(text, text, text, integer, integer);
create function public.search_public_providers(
  p_query text default '', p_category text default '', p_locality text default '', p_page integer default 1, p_page_size integer default 12
)
returns table (
  id uuid, slug text, name text, alternate_name text, name_zh text, description text, description_zh text,
  category text, category_zh text, activity_types text[], audience_age_min smallint, audience_age_max smallint,
  locality text, region text, service_area text, public_address text, public_phone text, public_email text,
  website_url text, social_links jsonb, logo_url text, cover_image_url text, status public.provider_status,
  created_at timestamptz, updated_at timestamptz, relevance_score integer, has_next_page boolean
)
language sql stable security invoker set search_path = '' as $$
with normalized as (
  select left(btrim(coalesce(p_query, '')), 80) query_text, left(btrim(coalesce(p_category, '')), 120) category_filter,
    left(btrim(coalesce(p_locality, '')), 160) locality_filter, greatest(1, least(coalesce(p_page, 1), 1000)) page_number,
    least(greatest(coalesce(p_page_size, 12), 1), 50) page_size
), prepared as (
  select n.*, '%' || replace(replace(replace(lower(query_text), chr(92), chr(92) || chr(92)), '%', chr(92) || '%'), '_', chr(92) || '_') || '%' query_pattern
  from normalized n
), ranked as (
  select p.*, case when n.query_text = '' then 0
    when lower(p.name) = lower(n.query_text) then 10000 when left(lower(p.name), char_length(n.query_text)) = lower(n.query_text) then 9000
    when lower(p.name) like n.query_pattern escape chr(92) then 8000 when lower(p.slug) like n.query_pattern escape chr(92) then 7000
    when exists (select 1 from public.provider_activity_categories pac join public.activity_categories c on c.id = pac.activity_category_id where pac.provider_id = p.id and c.status = 'active' and (lower(c.name_en) like n.query_pattern escape chr(92) or lower(c.name_zh) like n.query_pattern escape chr(92) or c.slug like n.query_pattern escape chr(92))) then 6500
    when lower(coalesce(p.category, '')) like n.query_pattern escape chr(92) then 6000 when lower(coalesce(p.locality, '')) like n.query_pattern escape chr(92) then 5000
    when lower(coalesce(p.description, '')) like n.query_pattern escape chr(92) then 4000 else 0 end
    + case when p.name_zh is not null then 2 else 0 end + case when p.description_zh is not null then 1 else 0 end
    + case when p.description is not null then 4 else 0 end + case when p.category is not null then 3 else 0 end
    + case when p.locality is not null then 2 else 0 end + case when p.website_url is not null then 1 else 0 end score,
    (case when p.description is not null then 4 else 0 end + case when p.category is not null then 3 else 0 end + case when p.locality is not null then 2 else 0 end + case when p.website_url is not null then 1 else 0 end) completeness
  from public.providers p cross join prepared n
  where p.status = 'active'::public.provider_status
    and (n.category_filter = '' or lower(coalesce(p.category, '')) = lower(n.category_filter) or exists (select 1 from public.provider_activity_categories pac join public.activity_categories c on c.id = pac.activity_category_id where pac.provider_id = p.id and c.status = 'active' and (lower(c.slug) = lower(n.category_filter) or lower(c.name_en) = lower(n.category_filter) or lower(c.name_zh) = lower(n.category_filter))))
    and (n.locality_filter = '' or lower(coalesce(p.locality, '')) = lower(n.locality_filter))
    and (n.query_text = '' or lower(p.name) like n.query_pattern escape chr(92) or lower(p.slug) like n.query_pattern escape chr(92) or lower(coalesce(p.alternate_name, '')) like n.query_pattern escape chr(92) or lower(coalesce(p.name_zh, '')) like n.query_pattern escape chr(92) or lower(coalesce(p.category, '')) like n.query_pattern escape chr(92) or lower(coalesce(p.category_zh, '')) like n.query_pattern escape chr(92) or lower(coalesce(p.locality, '')) like n.query_pattern escape chr(92) or lower(coalesce(p.description, '')) like n.query_pattern escape chr(92) or lower(coalesce(p.description_zh, '')) like n.query_pattern escape chr(92) or exists (select 1 from public.provider_activity_categories pac join public.activity_categories c on c.id = pac.activity_category_id where pac.provider_id = p.id and c.status = 'active' and (lower(c.name_en) like n.query_pattern escape chr(92) or lower(c.name_zh) like n.query_pattern escape chr(92) or c.slug like n.query_pattern escape chr(92))))
), numbered as (
  select ranked.*, n.page_number, n.page_size, row_number() over (order by score desc, completeness desc, lower(name), lower(slug), id) result_position,
    count(*) over () > ((n.page_number - 1) * n.page_size + n.page_size) has_more from ranked cross join prepared n
)
select id, slug, name, alternate_name, name_zh, description, description_zh, category, category_zh, activity_types, audience_age_min, audience_age_max, locality, region, service_area, public_address, public_phone, public_email, website_url, social_links, logo_url, cover_image_url, status, created_at, updated_at, score::integer, has_more
from numbered where result_position > ((page_number - 1) * page_size) and result_position <= ((page_number - 1) * page_size + page_size + 1) order by result_position;
$$;
revoke all on function public.search_public_providers(text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.search_public_providers(text, text, text, integer, integer) to anon, authenticated;
