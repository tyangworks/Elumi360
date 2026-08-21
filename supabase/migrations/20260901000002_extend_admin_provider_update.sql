create or replace function public.admin_update_provider(p_provider_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_min smallint; v_max smallint; v_activities text[];
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  begin
    v_min := nullif(p_payload->>'audience_age_min','')::smallint;
    v_max := nullif(p_payload->>'audience_age_max','')::smallint;
    if jsonb_typeof(p_payload->'activity_types') = 'array' then v_activities := array(select jsonb_array_elements_text(p_payload->'activity_types')); end if;
  exception when others then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end;
  update public.providers set
    slug = coalesce(p_payload->>'slug', slug), name = coalesce(p_payload->>'name', name), alternate_name = case when p_payload ? 'alternate_name' then nullif(p_payload->>'alternate_name','') else alternate_name end, name_zh = case when p_payload ? 'name_zh' then nullif(p_payload->>'name_zh','') else name_zh end,
    description = case when p_payload ? 'description' then nullif(p_payload->>'description','') else description end, description_zh = case when p_payload ? 'description_zh' then nullif(p_payload->>'description_zh','') else description_zh end, category = case when p_payload ? 'category' then nullif(p_payload->>'category','') else category end, category_zh = case when p_payload ? 'category_zh' then nullif(p_payload->>'category_zh','') else category_zh end,
    activity_types = case when p_payload ? 'activity_types' then v_activities else activity_types end, audience_age_min = case when p_payload ? 'audience_age_min' then v_min else audience_age_min end, audience_age_max = case when p_payload ? 'audience_age_max' then v_max else audience_age_max end,
    locality = case when p_payload ? 'locality' then nullif(p_payload->>'locality','') else locality end, region = case when p_payload ? 'region' then nullif(p_payload->>'region','') else region end, service_area = case when p_payload ? 'service_area' then nullif(p_payload->>'service_area','') else service_area end,
    public_address = case when p_payload ? 'public_address' then nullif(p_payload->>'public_address','') else public_address end, public_phone = case when p_payload ? 'public_phone' then nullif(p_payload->>'public_phone','') else public_phone end, public_email = case when p_payload ? 'public_email' then nullif(p_payload->>'public_email','') else public_email end, website_url = case when p_payload ? 'website_url' then nullif(p_payload->>'website_url','') else website_url end,
    logo_url = case when p_payload ? 'logo_url' then nullif(p_payload->>'logo_url','') else logo_url end, cover_image_url = case when p_payload ? 'cover_image_url' then nullif(p_payload->>'cover_image_url','') else cover_image_url end, social_links = case when p_payload ? 'social_links' then p_payload->'social_links' else social_links end
  where id = p_provider_id and (p_expected_updated_at is null or updated_at = p_expected_updated_at) returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Provider changed or is unavailable.'; end if;
  return v_id;
end; $$;
