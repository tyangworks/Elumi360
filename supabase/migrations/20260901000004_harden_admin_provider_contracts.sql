create or replace function public.admin_normalize_activity_types(p_value jsonb)
returns text[] language plpgsql immutable set search_path = '' as $$
declare v_values text[];
begin
  if p_value is null or p_value = 'null'::jsonb then return null; end if;
  if jsonb_typeof(p_value) <> 'array' then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
  select array_agg(distinct btrim(value) order by btrim(value)) into v_values
  from jsonb_array_elements_text(p_value) values(value)
  where length(btrim(value)) between 1 and 120;
  if coalesce(jsonb_array_length(p_value), 0) = 0 or v_values is null
    or coalesce(array_length(v_values, 1), 0) <> jsonb_array_length(p_value)
    or array_length(v_values, 1) > 12 then
    raise exception using errcode = '22023', message = 'Provider profile is invalid.';
  end if;
  return v_values;
end; $$;

create or replace function public.admin_normalize_social_links(p_value jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare v_key text; v_value text; v_result jsonb := '{}'::jsonb;
begin
  if p_value is null or p_value = 'null'::jsonb then return null; end if;
  if jsonb_typeof(p_value) <> 'object' then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
  for v_key, v_value in select key, value from jsonb_each_text(p_value) loop
    if lower(v_key) not in ('facebook', 'instagram', 'youtube', 'linkedin', 'tiktok')
      or v_value !~ '^https?://[^[:space:]]+$' then
      raise exception using errcode = '22023', message = 'Provider profile is invalid.';
    end if;
    v_result := v_result || jsonb_build_object(lower(v_key), v_value);
  end loop;
  return v_result;
end; $$;

create or replace function public.admin_list_provider_page(
  p_query text default '', p_status public.provider_status default null,
  p_page integer default 1, p_page_size integer default 25,
  p_sort text default 'updated_desc'
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_rows jsonb; v_page integer := greatest(1, least(coalesce(p_page, 1), 1000)); v_size integer := least(greatest(coalesce(p_page_size, 25), 1), 100);
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  with rows as (
    select p.* from public.providers p
    where (coalesce(btrim(p_query), '') = '' or p.name ilike '%' || btrim(p_query) || '%' or p.slug ilike '%' || btrim(p_query) || '%')
      and (p_status is null or p.status = p_status)
    order by case when p_sort = 'name_asc' then lower(p.name) end asc, case when p_sort = 'name_desc' then lower(p.name) end desc, case when p_sort = 'updated_asc' then p.updated_at end asc, case when p_sort = 'status' then p.status::text end asc, p.updated_at desc, p.id
    offset ((v_page - 1) * v_size) limit v_size + 1
  ) select coalesce(jsonb_agg(to_jsonb(rows)), '[]'::jsonb) into v_rows from rows;
  return jsonb_build_object('providers', case when jsonb_array_length(v_rows) > v_size then v_rows - (jsonb_array_length(v_rows) - 1) else v_rows end, 'has_next_page', jsonb_array_length(v_rows) > v_size);
end; $$;

create or replace function public.admin_update_provider(p_provider_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_min smallint; v_max smallint; v_activities text[]; v_social jsonb;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  begin
    v_min := nullif(p_payload->>'audience_age_min','')::smallint; v_max := nullif(p_payload->>'audience_age_max','')::smallint;
    if v_min is not null and (v_min < 0 or v_min > 125) or v_max is not null and (v_max < 0 or v_max > 125) or v_min is not null and v_max is not null and v_min > v_max then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
    if p_payload ? 'activity_types' then v_activities := public.admin_normalize_activity_types(p_payload->'activity_types'); end if;
    if p_payload ? 'social_links' then v_social := public.admin_normalize_social_links(p_payload->'social_links'); end if;
  exception when others then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end;
  update public.providers set slug = coalesce(p_payload->>'slug', slug), name = coalesce(p_payload->>'name', name), alternate_name = case when p_payload ? 'alternate_name' then nullif(p_payload->>'alternate_name','') else alternate_name end, name_zh = case when p_payload ? 'name_zh' then nullif(p_payload->>'name_zh','') else name_zh end, description = case when p_payload ? 'description' then nullif(p_payload->>'description','') else description end, description_zh = case when p_payload ? 'description_zh' then nullif(p_payload->>'description_zh','') else description_zh end, category = case when p_payload ? 'category' then nullif(p_payload->>'category','') else category end, category_zh = case when p_payload ? 'category_zh' then nullif(p_payload->>'category_zh','') else category_zh end, activity_types = case when p_payload ? 'activity_types' then v_activities else activity_types end, audience_age_min = case when p_payload ? 'audience_age_min' then v_min else audience_age_min end, audience_age_max = case when p_payload ? 'audience_age_max' then v_max else audience_age_max end, locality = case when p_payload ? 'locality' then nullif(p_payload->>'locality','') else locality end, region = case when p_payload ? 'region' then nullif(p_payload->>'region','') else region end, service_area = case when p_payload ? 'service_area' then nullif(p_payload->>'service_area','') else service_area end, public_address = case when p_payload ? 'public_address' then nullif(p_payload->>'public_address','') else public_address end, public_phone = case when p_payload ? 'public_phone' then nullif(p_payload->>'public_phone','') else public_phone end, public_email = case when p_payload ? 'public_email' then nullif(p_payload->>'public_email','') else public_email end, website_url = case when p_payload ? 'website_url' then nullif(p_payload->>'website_url','') else website_url end, logo_url = case when p_payload ? 'logo_url' then nullif(p_payload->>'logo_url','') else logo_url end, cover_image_url = case when p_payload ? 'cover_image_url' then nullif(p_payload->>'cover_image_url','') else cover_image_url end, social_links = case when p_payload ? 'social_links' then v_social else social_links end where id = p_provider_id and (p_expected_updated_at is null or updated_at = p_expected_updated_at) returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Provider changed or is unavailable.'; end if; return v_id;
end; $$;

create or replace function public.admin_create_provider(p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_min smallint; v_max smallint; v_activities text[]; v_social jsonb;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  begin
    v_min := nullif(p_payload->>'audience_age_min','')::smallint; v_max := nullif(p_payload->>'audience_age_max','')::smallint;
    if v_min is not null and (v_min < 0 or v_min > 125) or v_max is not null and (v_max < 0 or v_max > 125) or v_min is not null and v_max is not null and v_min > v_max then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
    if p_payload ? 'activity_types' then v_activities := public.admin_normalize_activity_types(p_payload->'activity_types'); end if;
    if p_payload ? 'social_links' then v_social := public.admin_normalize_social_links(p_payload->'social_links'); end if;
  exception when others then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end;
  insert into public.providers (slug, name, alternate_name, name_zh, description, description_zh, category, category_zh, activity_types, audience_age_min, audience_age_max, locality, region, service_area, public_address, public_phone, public_email, website_url, social_links, logo_url, cover_image_url, status)
  values (p_payload->>'slug', p_payload->>'name', nullif(p_payload->>'alternate_name',''), nullif(p_payload->>'name_zh',''), nullif(p_payload->>'description',''), nullif(p_payload->>'description_zh',''), nullif(p_payload->>'category',''), nullif(p_payload->>'category_zh',''), v_activities, v_min, v_max, nullif(p_payload->>'locality',''), nullif(p_payload->>'region',''), nullif(p_payload->>'service_area',''), nullif(p_payload->>'public_address',''), nullif(p_payload->>'public_phone',''), nullif(p_payload->>'public_email',''), nullif(p_payload->>'website_url',''), v_social, nullif(p_payload->>'logo_url',''), nullif(p_payload->>'cover_image_url',''), coalesce(nullif(p_payload->>'status','')::public.provider_status, 'inactive')) returning id into v_id;
  return v_id;
exception when invalid_text_representation or numeric_value_out_of_range then raise exception using errcode = '22023', message = 'Provider profile is invalid.';
end; $$;

revoke all on function public.admin_normalize_activity_types(jsonb), public.admin_normalize_social_links(jsonb), public.admin_list_provider_page(text, public.provider_status, integer, integer, text) from public, anon, authenticated;
grant execute on function public.admin_list_provider_page(text, public.provider_status, integer, integer, text) to authenticated;
