create or replace function public.admin_create_provider(p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_min smallint;
  v_max smallint;
  v_activities text[];
  v_social jsonb;
  v_social_key text;
  v_social_value text;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Admin authorization required.';
  end if;
  begin
    v_min := nullif(p_payload->>'audience_age_min', '')::smallint;
    v_max := nullif(p_payload->>'audience_age_max', '')::smallint;
    if v_min is not null and (v_min < 0 or v_min > 125) then
      raise exception using errcode = '22023', message = 'Provider profile is invalid.';
    end if;
    if v_max is not null and (v_max < 0 or v_max > 125) then
      raise exception using errcode = '22023', message = 'Provider profile is invalid.';
    end if;
    if v_min is not null and v_max is not null and v_min > v_max then
      raise exception using errcode = '22023', message = 'Provider profile is invalid.';
    end if;
    if p_payload ? 'activity_types' then
      if jsonb_typeof(p_payload->'activity_types') <> 'array' then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
      v_activities := array(select jsonb_array_elements_text(p_payload->'activity_types'));
      if coalesce(array_length(v_activities, 1), 0) > 12 then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
    end if;
    if p_payload ? 'social_links' then
      if jsonb_typeof(p_payload->'social_links') <> 'object' then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
      v_social := p_payload->'social_links';
      for v_social_key, v_social_value in select key, value from jsonb_each_text(v_social) loop
        if lower(v_social_key) not in ('facebook', 'instagram', 'youtube', 'linkedin', 'tiktok')
          or v_social_value !~ '^https?://[^[:space:]]+$' then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
      end loop;
    end if;
  exception when others then
    raise exception using errcode = '22023', message = 'Provider profile is invalid.';
  end;
  insert into public.providers (
    slug, name, alternate_name, name_zh, description, description_zh,
    category, category_zh, activity_types, audience_age_min, audience_age_max,
    locality, region, service_area, public_address, public_phone, public_email,
    website_url, social_links, logo_url, cover_image_url, status
  ) values (
    p_payload->>'slug', p_payload->>'name', nullif(p_payload->>'alternate_name',''),
    nullif(p_payload->>'name_zh',''), nullif(p_payload->>'description',''),
    nullif(p_payload->>'description_zh',''), nullif(p_payload->>'category',''),
    nullif(p_payload->>'category_zh',''), v_activities, v_min, v_max,
    nullif(p_payload->>'locality',''), nullif(p_payload->>'region',''),
    nullif(p_payload->>'service_area',''), nullif(p_payload->>'public_address',''),
    nullif(p_payload->>'public_phone',''), nullif(p_payload->>'public_email',''),
    nullif(p_payload->>'website_url',''), v_social, nullif(p_payload->>'logo_url',''),
    nullif(p_payload->>'cover_image_url',''), coalesce(nullif(p_payload->>'status','')::public.provider_status, 'inactive')
  ) returning id into v_id;
  return v_id;
exception when invalid_text_representation or numeric_value_out_of_range then
  raise exception using errcode = '22023', message = 'Provider profile is invalid.';
end; $$;

revoke all on function public.admin_create_provider(jsonb) from public, anon, authenticated;
grant execute on function public.admin_create_provider(jsonb) to authenticated;
