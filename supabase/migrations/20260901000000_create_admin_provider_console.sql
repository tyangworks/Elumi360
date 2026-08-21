create function public.admin_list_providers(
  p_query text default '', p_status public.provider_status default null,
  p_page integer default 1, p_page_size integer default 25
)
returns setof public.providers
language plpgsql security definer set search_path = '' as $$
declare v_page integer := greatest(1, least(coalesce(p_page, 1), 1000)); v_size integer := least(greatest(coalesce(p_page_size, 25), 1), 100);
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  return query select p.* from public.providers p
    where (coalesce(btrim(p_query), '') = '' or p.name ilike '%' || btrim(p_query) || '%' or p.slug ilike '%' || btrim(p_query) || '%')
      and (p_status is null or p.status = p_status)
    order by p.updated_at desc, p.id
    offset ((v_page - 1) * v_size) limit v_size;
end; $$;

create function public.admin_create_provider(p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  insert into public.providers (slug, name, alternate_name, name_zh, description, description_zh, category, category_zh, activity_types, audience_age_min, audience_age_max, locality, region, service_area, public_address, public_phone, public_email, website_url, social_links, logo_url, cover_image_url, status)
  values (p_payload->>'slug', p_payload->>'name', nullif(p_payload->>'alternate_name',''), nullif(p_payload->>'name_zh',''), nullif(p_payload->>'description',''), nullif(p_payload->>'description_zh',''), nullif(p_payload->>'category',''), nullif(p_payload->>'category_zh',''), case when jsonb_typeof(p_payload->'activity_types') = 'array' then array(select jsonb_array_elements_text(p_payload->'activity_types')) end, nullif(p_payload->>'audience_age_min','')::smallint, nullif(p_payload->>'audience_age_max','')::smallint, nullif(p_payload->>'locality',''), nullif(p_payload->>'region',''), nullif(p_payload->>'service_area',''), nullif(p_payload->>'public_address',''), nullif(p_payload->>'public_phone',''), nullif(p_payload->>'public_email',''), nullif(p_payload->>'website_url',''), case when jsonb_typeof(p_payload->'social_links') = 'object' then p_payload->'social_links' end, nullif(p_payload->>'logo_url',''), nullif(p_payload->>'cover_image_url',''), coalesce(nullif(p_payload->>'status','')::public.provider_status, 'inactive'))
  returning id into v_id;
  return v_id;
end; $$;

create function public.admin_update_provider(p_provider_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  update public.providers set
    slug = coalesce(p_payload->>'slug', slug), name = coalesce(p_payload->>'name', name), alternate_name = case when p_payload ? 'alternate_name' then nullif(p_payload->>'alternate_name','') else alternate_name end,
    name_zh = case when p_payload ? 'name_zh' then nullif(p_payload->>'name_zh','') else name_zh end, description = case when p_payload ? 'description' then nullif(p_payload->>'description','') else description end, description_zh = case when p_payload ? 'description_zh' then nullif(p_payload->>'description_zh','') else description_zh end,
    category = case when p_payload ? 'category' then nullif(p_payload->>'category','') else category end, category_zh = case when p_payload ? 'category_zh' then nullif(p_payload->>'category_zh','') else category_zh end, locality = case when p_payload ? 'locality' then nullif(p_payload->>'locality','') else locality end, region = case when p_payload ? 'region' then nullif(p_payload->>'region','') else region end, service_area = case when p_payload ? 'service_area' then nullif(p_payload->>'service_area','') else service_area end,
    public_address = case when p_payload ? 'public_address' then nullif(p_payload->>'public_address','') else public_address end, public_phone = case when p_payload ? 'public_phone' then nullif(p_payload->>'public_phone','') else public_phone end, public_email = case when p_payload ? 'public_email' then nullif(p_payload->>'public_email','') else public_email end, website_url = case when p_payload ? 'website_url' then nullif(p_payload->>'website_url','') else website_url end,
    logo_url = case when p_payload ? 'logo_url' then nullif(p_payload->>'logo_url','') else logo_url end, cover_image_url = case when p_payload ? 'cover_image_url' then nullif(p_payload->>'cover_image_url','') else cover_image_url end, social_links = case when p_payload ? 'social_links' then p_payload->'social_links' else social_links end
  where id = p_provider_id and (p_expected_updated_at is null or updated_at = p_expected_updated_at) returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Provider changed or is unavailable.'; end if;
  return v_id;
end; $$;

create function public.admin_set_provider_status(p_provider_id uuid, p_status public.provider_status, p_expected_updated_at timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  update public.providers set status = p_status where id = p_provider_id and (p_expected_updated_at is null or updated_at = p_expected_updated_at) returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Provider changed or is unavailable.'; end if;
  return v_id;
end; $$;

revoke all on function public.admin_list_providers(text, public.provider_status, integer, integer), public.admin_create_provider(jsonb), public.admin_update_provider(uuid, jsonb, timestamptz), public.admin_set_provider_status(uuid, public.provider_status, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_list_providers(text, public.provider_status, integer, integer), public.admin_create_provider(jsonb), public.admin_update_provider(uuid, jsonb, timestamptz), public.admin_set_provider_status(uuid, public.provider_status, timestamptz) to authenticated;
