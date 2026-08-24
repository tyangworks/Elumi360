-- TASK-042: Provider members may edit public profile fields, but the public
-- slug remains a system-managed identity and is never accepted from a member.
create or replace function public.provider_update_for_member(
  p_provider_id uuid,
  p_payload jsonb,
  p_expected_updated_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_expected_updated_at is null then
    raise exception using errcode = '22023', message = 'A current Provider version is required.';
  end if;
  if not exists (
    select 1
    from public.provider_memberships
    where provider_id = p_provider_id
      and profile_id = (select auth.uid())
      and status = 'active'::public.provider_membership_status
  ) then
    raise exception using errcode = '42501', message = 'Provider membership required.';
  end if;

  update public.providers set
    name = coalesce(nullif(pg_catalog.btrim(p_payload->>'name'), ''), name),
    name_zh = case when p_payload ? 'name_zh' then nullif(p_payload->>'name_zh', '') else name_zh end,
    description = case when p_payload ? 'description' then nullif(p_payload->>'description', '') else description end,
    description_zh = case when p_payload ? 'description_zh' then nullif(p_payload->>'description_zh', '') else description_zh end,
    category = case when p_payload ? 'category' then nullif(p_payload->>'category', '') else category end,
    category_zh = case when p_payload ? 'category_zh' then nullif(p_payload->>'category_zh', '') else category_zh end,
    locality = case when p_payload ? 'locality' then nullif(p_payload->>'locality', '') else locality end,
    region = case when p_payload ? 'region' then nullif(p_payload->>'region', '') else region end,
    service_area = case when p_payload ? 'service_area' then nullif(p_payload->>'service_area', '') else service_area end,
    public_phone = case when p_payload ? 'public_phone' then nullif(p_payload->>'public_phone', '') else public_phone end,
    public_email = case when p_payload ? 'public_email' then nullif(p_payload->>'public_email', '') else public_email end,
    website_url = case when p_payload ? 'website_url' then nullif(p_payload->>'website_url', '') else website_url end,
    activity_types = case when p_payload ? 'activity_types' then array(select jsonb_array_elements_text(p_payload->'activity_types')) else activity_types end,
    audience_age_min = case when p_payload ? 'audience_age_min' then nullif(p_payload->>'audience_age_min', '')::smallint else audience_age_min end,
    audience_age_max = case when p_payload ? 'audience_age_max' then nullif(p_payload->>'audience_age_max', '')::smallint else audience_age_max end,
    social_links = case
      when p_payload ? 'social_links' then
        case when pg_catalog.jsonb_typeof(p_payload->'social_links') = 'object'
          then p_payload->'social_links'
          else null
        end
      else social_links
    end,
    logo_url = case when p_payload ? 'logo_url' then nullif(p_payload->>'logo_url', '') else logo_url end,
    cover_image_url = case when p_payload ? 'cover_image_url' then nullif(p_payload->>'cover_image_url', '') else cover_image_url end
  where id = p_provider_id and updated_at = p_expected_updated_at
  returning id into v_id;

  if v_id is null then
    raise exception using errcode = '40001', message = 'Provider changed or is unavailable.';
  end if;
  return v_id;
end;
$$;
