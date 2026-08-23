create or replace function public.provider_list_manageable()
returns setof public.providers
language sql
security definer
set search_path = ''
as $$
  select p.*
  from public.providers p
  join public.provider_memberships m on m.provider_id = p.id
  where m.profile_id = (select auth.uid())
    and m.status = 'active'::public.provider_membership_status
  order by p.updated_at desc, p.id;
$$;

create or replace function public.provider_get_manageable(p_provider_id uuid)
returns public.providers
language sql
security definer
set search_path = ''
as $$
  select p.*
  from public.providers p
  join public.provider_memberships m on m.provider_id = p.id
  where p.id = p_provider_id
    and m.profile_id = (select auth.uid())
    and m.status = 'active'::public.provider_membership_status;
$$;

create or replace function public.provider_create_for_owner(p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_uid uuid := (select auth.uid());
  v_slug text := pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug'));
  v_name text := pg_catalog.btrim(p_payload->>'name');
begin
  if v_uid is null then raise exception using errcode = '42501', message = 'Authentication required.'; end if;
  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 120
     or v_name is null or length(v_name) not between 1 and 200 then
    raise exception using errcode = '22023', message = 'Provider profile is invalid.';
  end if;
  insert into public.providers (slug, name, name_zh, description, description_zh, category, category_zh, locality, region, service_area, public_address, public_phone, public_email, website_url, activity_types, audience_age_min, audience_age_max, social_links, logo_url, cover_image_url, status)
  values (v_slug, v_name, nullif(p_payload->>'name_zh',''), nullif(p_payload->>'description',''), nullif(p_payload->>'description_zh',''), nullif(p_payload->>'category',''), nullif(p_payload->>'category_zh',''), nullif(p_payload->>'locality',''), nullif(p_payload->>'region',''), nullif(p_payload->>'service_area',''), nullif(p_payload->>'public_address',''), nullif(p_payload->>'public_phone',''), nullif(p_payload->>'public_email',''), nullif(p_payload->>'website_url',''), case when p_payload ? 'activity_types' then array(select jsonb_array_elements_text(p_payload->'activity_types')) else null end, nullif(p_payload->>'audience_age_min','')::smallint, nullif(p_payload->>'audience_age_max','')::smallint, case when jsonb_typeof(p_payload->'social_links') = 'object' then p_payload->'social_links' else null end, nullif(p_payload->>'logo_url',''), nullif(p_payload->>'cover_image_url',''), 'inactive'::public.provider_status)
  returning id into v_id;
  insert into public.provider_memberships (provider_id, profile_id, role, status)
  values (v_id, v_uid, 'owner'::public.provider_membership_role, 'active'::public.provider_membership_status);
  return v_id;
exception when unique_violation then
  raise exception using errcode = '23505', message = 'Provider slug is already in use.';
when others then
  if sqlstate in ('22023','22P02','22003') then raise exception using errcode = '22023', message = 'Provider profile is invalid.'; end if;
  raise;
end;
$$;

create or replace function public.provider_update_for_member(p_provider_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.provider_memberships where provider_id = p_provider_id and profile_id = (select auth.uid()) and status = 'active'::public.provider_membership_status) then
    raise exception using errcode = '42501', message = 'Provider membership required.';
  end if;
  update public.providers set
    slug = coalesce(nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')),''), slug),
    name = coalesce(nullif(pg_catalog.btrim(p_payload->>'name'),''), name),
    name_zh = case when p_payload ? 'name_zh' then nullif(p_payload->>'name_zh','') else name_zh end,
    description = case when p_payload ? 'description' then nullif(p_payload->>'description','') else description end,
    description_zh = case when p_payload ? 'description_zh' then nullif(p_payload->>'description_zh','') else description_zh end,
    category = case when p_payload ? 'category' then nullif(p_payload->>'category','') else category end,
    category_zh = case when p_payload ? 'category_zh' then nullif(p_payload->>'category_zh','') else category_zh end,
    locality = case when p_payload ? 'locality' then nullif(p_payload->>'locality','') else locality end,
    region = case when p_payload ? 'region' then nullif(p_payload->>'region','') else region end,
    service_area = case when p_payload ? 'service_area' then nullif(p_payload->>'service_area','') else service_area end,
    public_address = case when p_payload ? 'public_address' then nullif(p_payload->>'public_address','') else public_address end,
    public_phone = case when p_payload ? 'public_phone' then nullif(p_payload->>'public_phone','') else public_phone end,
    public_email = case when p_payload ? 'public_email' then nullif(p_payload->>'public_email','') else public_email end,
    website_url = case when p_payload ? 'website_url' then nullif(p_payload->>'website_url','') else website_url end,
    activity_types = case when p_payload ? 'activity_types' then array(select jsonb_array_elements_text(p_payload->'activity_types')) else activity_types end,
    audience_age_min = case when p_payload ? 'audience_age_min' then nullif(p_payload->>'audience_age_min','')::smallint else audience_age_min end,
    audience_age_max = case when p_payload ? 'audience_age_max' then nullif(p_payload->>'audience_age_max','')::smallint else audience_age_max end,
    social_links = case when p_payload ? 'social_links' then p_payload->'social_links' else social_links end,
    logo_url = case when p_payload ? 'logo_url' then nullif(p_payload->>'logo_url','') else logo_url end,
    cover_image_url = case when p_payload ? 'cover_image_url' then nullif(p_payload->>'cover_image_url','') else cover_image_url end
  where id = p_provider_id and (p_expected_updated_at is null or updated_at = p_expected_updated_at)
  returning id into v_id;
  if v_id is null then raise exception using errcode = '40001', message = 'Provider changed or is unavailable.'; end if;
  return v_id;
exception when unique_violation then
  raise exception using errcode = '23505', message = 'Provider slug is already in use.';
end;
$$;

revoke all on function public.provider_list_manageable(), public.provider_get_manageable(uuid), public.provider_create_for_owner(jsonb), public.provider_update_for_member(uuid,jsonb,timestamptz) from public, anon, authenticated;
grant execute on function public.provider_list_manageable(), public.provider_get_manageable(uuid), public.provider_create_for_owner(jsonb), public.provider_update_for_member(uuid,jsonb,timestamptz) to authenticated;
