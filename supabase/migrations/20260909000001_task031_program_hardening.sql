create or replace function public.program_media_is_valid(p_media jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare v_item jsonb;
begin
  if pg_catalog.jsonb_typeof(coalesce(p_media, '[]'::jsonb)) <> 'array' or pg_catalog.jsonb_array_length(coalesce(p_media, '[]'::jsonb)) > 12 then return false; end if;
  for v_item in select value from jsonb_array_elements(coalesce(p_media, '[]'::jsonb)) loop
    if pg_catalog.jsonb_typeof(v_item) <> 'object' or coalesce(v_item->>'url','') !~ '^https://[^[:space:]]+$' or pg_catalog.char_length(v_item->>'url') > 2048 or (v_item ? 'alt_en' and pg_catalog.char_length(v_item->>'alt_en') > 200) or (v_item ? 'alt_zh' and pg_catalog.char_length(v_item->>'alt_zh') > 200) then return false; end if;
  end loop;
  return true;
end; $$;

alter table public.programs add constraint programs_media_items_check check (public.program_media_is_valid(media));

create or replace function public.program_validate_payload(p_payload jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare v_slug text := pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug'));
begin
  if v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or pg_catalog.char_length(v_slug) not between 1 and 120
    or pg_catalog.char_length(coalesce(p_payload->>'title_en','')) not between 1 and 200
    or pg_catalog.char_length(coalesce(p_payload->>'title_zh','')) not between 1 and 200
    or not public.program_media_is_valid(coalesce(p_payload->'media','[]'::jsonb)) then
    raise exception 'Program is invalid.' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_payload->'location_ids','[]'::jsonb)) <> 'array' then raise exception 'Program locations are invalid.' using errcode = '22023'; end if;
end;
$$;

drop policy if exists program_locations_public_read on public.program_locations;
create policy program_locations_public_read on public.program_locations for select to anon, authenticated using (
  exists (select 1 from public.programs p join public.providers pr on pr.id = p.provider_id join public.locations l on l.id = program_locations.location_id where p.id = program_locations.program_id and p.status = 'published' and pr.status = 'active' and l.status = 'active')
);
grant execute on function public.location_is_member(uuid) to authenticated;

alter table public.admin_audit_events drop constraint admin_audit_events_target_check;
alter table public.admin_audit_events add constraint admin_audit_events_target_check check (target_type in ('provider','location','program','import_batch','import_record','claim','membership'));

create or replace function public.audit_material_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_action text; v_target_type text; v_target_id uuid; v_summary jsonb := '{}'::jsonb; v_old_status text; v_new_status text;
begin
  if current_user not in ('authenticated', 'postgres') then return new; end if;
  if tg_table_name in ('providers','locations','programs') then
    v_target_type := case when tg_table_name = 'providers' then 'provider' when tg_table_name = 'locations' then 'location' else 'program' end;
    v_target_id := coalesce(new.id, old.id);
    v_action := case when tg_op = 'INSERT' then 'create' when coalesce(old.status::text,'') <> coalesce(new.status::text,'') then 'status_change' else 'update' end;
    v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_import_batches' then v_target_type := 'import_batch'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'import' else 'status_change' end; v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_import_records' then v_target_type := 'import_record'; v_target_id := coalesce(new.id, old.id); v_action := case when tg_op = 'INSERT' then 'import' else 'status_change' end; v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_claim_requests' then if not public.has_platform_role('admin'::public.platform_role) then return new; end if; v_target_type := 'claim'; v_target_id := coalesce(new.id, old.id); v_action := 'claim_review'; v_old_status := old.status::text; v_new_status := new.status::text;
  elsif tg_table_name = 'provider_memberships' then v_target_type := 'membership'; v_target_id := coalesce(new.provider_id, old.provider_id); v_action := case when tg_op = 'INSERT' then 'create' else 'update' end; v_old_status := old.status::text; v_new_status := new.status::text;
  else return new; end if;
  if v_old_status is not null or v_new_status is not null then v_summary := pg_catalog.jsonb_build_object('status_before', v_old_status, 'status_after', v_new_status); end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, summary) values ((select auth.uid()), v_action, v_target_type, v_target_id, v_summary);
  return new;
end; $$;

create trigger programs_admin_audit after insert or update on public.programs for each row execute function public.audit_material_change();

create or replace function public.record_program_audit_event(p_target_id uuid default null, p_outcome text default 'failed', p_reason text default 'program_mutation_failed', p_correlation_id text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if p_outcome not in ('invalid', 'failed', 'rejected') then raise exception 'Invalid audit outcome.' using errcode = '22023'; end if;
  insert into public.admin_audit_events (actor_profile_id, action, target_type, target_id, correlation_id, outcome, summary) values ((select auth.uid()), 'status_change', 'program', p_target_id, coalesce(nullif(pg_catalog.btrim(p_correlation_id), ''), pg_catalog.txid_current()::text), p_outcome, pg_catalog.jsonb_build_object('reason', pg_catalog.left(coalesce(p_reason, 'program_mutation_failed'), 80))) returning id into v_id;
  return v_id;
end; $$;
revoke all on function public.record_program_audit_event(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.record_program_audit_event(uuid,text,text,text) to authenticated;

create or replace function public.public_list_discoverable_programs(p_query text default null, p_category text default null, p_locality text default null, p_page integer default 1)
returns table (id uuid, provider_id uuid, provider_slug text, provider_name_en text, provider_name_zh text, activity_category_id uuid, category_name_en text, category_name_zh text, title_en text, title_zh text, short_description_en text, short_description_zh text, media jsonb, locality text) language sql stable security definer set search_path = '' as $$
  select p.id, p.provider_id, pr.slug, pr.name, pr.name_zh, p.activity_category_id, c.name_en, c.name_zh, p.title_en, p.title_zh, p.short_description_en, p.short_description_zh, p.media, nullif(string_agg(distinct l.city, ', ' order by l.city), '')
  from public.programs p join public.providers pr on pr.id = p.provider_id join public.activity_categories c on c.id = p.activity_category_id left join public.program_locations pl on pl.program_id = p.id left join public.locations l on l.id = pl.location_id and l.status = 'active'
  where p.status = 'published' and pr.status = 'active' and c.status = 'active' and (nullif(pg_catalog.btrim(p_query),'') is null or p.title_en ilike '%' || pg_catalog.btrim(p_query) || '%' or p.title_zh ilike '%' || pg_catalog.btrim(p_query) || '%' or p.short_description_en ilike '%' || pg_catalog.btrim(p_query) || '%' or p.short_description_zh ilike '%' || pg_catalog.btrim(p_query) || '%') and (nullif(pg_catalog.btrim(p_category),'') is null or c.name_en = p_category or c.name_zh = p_category) and (nullif(pg_catalog.btrim(p_locality),'') is null or l.city = p_locality)
  group by p.id, pr.slug, pr.name, pr.name_zh, c.name_en, c.name_zh
  order by p.updated_at desc, p.id limit 24 offset greatest(coalesce(p_page,1)-1,0)*24;
$$;
revoke all on function public.public_list_discoverable_programs(text,text,text,integer) from public, anon, authenticated;
grant execute on function public.public_list_discoverable_programs(text,text,text,integer) to anon, authenticated;

create or replace function public.admin_list_programs(p_provider_id uuid)
returns setof public.programs language sql stable security definer set search_path = '' as $$
  select p.* from public.programs p where p.provider_id = p_provider_id and public.has_platform_role('admin'::public.platform_role) order by p.updated_at desc, p.id;
$$;
revoke all on function public.admin_list_programs(uuid) from public, anon, authenticated;
grant execute on function public.admin_list_programs(uuid) to authenticated;
