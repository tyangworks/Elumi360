-- TASK-043: keep public/provider identities server-derived while allowing
-- provider-facing forms to use human business inputs.

create or replace function public.program_validate_payload(p_payload jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare v_slug text := nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), '');
begin
  if (v_slug is not null and (v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or pg_catalog.char_length(v_slug) > 120))
    or pg_catalog.char_length(coalesce(p_payload->>'title_en','')) not between 1 and 200
    or pg_catalog.char_length(coalesce(p_payload->>'title_zh','')) not between 1 and 200 then
    raise exception 'Program is invalid.' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_payload->'location_ids','[]'::jsonb)) <> 'array' then
    raise exception 'Program locations are invalid.' using errcode = '22023';
  end if;
end; $$;

create or replace function public.provider_create_program(p_provider_id uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_location uuid; v_slug text;
begin
  if not public.location_is_member(p_provider_id) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  perform public.program_validate_payload(p_payload);
  if not exists (select 1 from public.activity_categories c where c.id = (p_payload->>'activity_category_id')::uuid and c.status = 'active') then raise exception 'Active Activity Category required.' using errcode = '22023'; end if;
  v_slug := nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), '');
  v_slug := coalesce(nullif(pg_catalog.regexp_replace(pg_catalog.regexp_replace(v_slug, '[^a-z0-9]+', '-', 'g'), '(^-|-$)', '', 'g'), ''), 'program-' || pg_catalog.substr(pg_catalog.md5(coalesce(p_payload->>'title_en','') || coalesce(p_payload->>'title_zh','') || p_provider_id::text), 1, 12));
  insert into public.programs (provider_id, activity_category_id, slug, title_en, title_zh, short_description_en, short_description_zh, description_en, description_zh, skill_level, age_min, age_max, media)
  values (p_provider_id, (p_payload->>'activity_category_id')::uuid, v_slug, pg_catalog.btrim(p_payload->>'title_en'), pg_catalog.btrim(p_payload->>'title_zh'), nullif(p_payload->>'short_description_en',''), nullif(p_payload->>'short_description_zh',''), nullif(p_payload->>'description_en',''), nullif(p_payload->>'description_zh',''), nullif(p_payload->>'skill_level',''), nullif(p_payload->>'age_min','')::smallint, nullif(p_payload->>'age_max','')::smallint, coalesce(p_payload->'media','[]'::jsonb)) returning id into v_id;
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop
    if not exists (select 1 from public.locations l where l.id = v_location and l.provider_id = p_provider_id) then raise exception 'Location must belong to the Provider.' using errcode = '22023'; end if;
    insert into public.program_locations(program_id, location_id) values (v_id, v_location);
  end loop;
  return v_id;
exception when others then
  if sqlstate in ('22023','22P02','22003') then raise exception 'Program is invalid.' using errcode = '22023'; end if;
  raise;
end; $$;

create or replace function public.provider_update_program(p_program_id uuid, p_payload jsonb, p_expected_updated_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid; v_location uuid; v_slug text;
begin
  select provider_id, slug into v_provider, v_slug from public.programs where id = p_program_id for update;
  if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if;
  if not exists (select 1 from public.programs where id = p_program_id and updated_at = p_expected_updated_at) then raise exception 'Program changed.' using errcode = '40001'; end if;
  perform public.program_validate_payload(p_payload);
  if not exists (select 1 from public.activity_categories c where c.id = (p_payload->>'activity_category_id')::uuid and c.status = 'active') then raise exception 'Active Activity Category required.' using errcode = '22023'; end if;
  update public.programs set activity_category_id = (p_payload->>'activity_category_id')::uuid, slug = coalesce(nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), ''), v_slug), title_en = pg_catalog.btrim(p_payload->>'title_en'), title_zh = pg_catalog.btrim(p_payload->>'title_zh'), short_description_en = nullif(p_payload->>'short_description_en',''), short_description_zh = nullif(p_payload->>'short_description_zh',''), description_en = nullif(p_payload->>'description_en',''), description_zh = nullif(p_payload->>'description_zh',''), skill_level = nullif(p_payload->>'skill_level',''), age_min = nullif(p_payload->>'age_min','')::smallint, age_max = nullif(p_payload->>'age_max','')::smallint, media = coalesce(p_payload->'media','[]'::jsonb) where id = p_program_id;
  delete from public.program_locations where program_id = p_program_id;
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop
    if not exists (select 1 from public.locations l where l.id = v_location and l.provider_id = v_provider) then raise exception 'Location must belong to the Provider.' using errcode = '22023'; end if;
    insert into public.program_locations(program_id, location_id) values (p_program_id, v_location);
  end loop;
exception when others then
  if sqlstate in ('22023','22P02','22003') then raise exception 'Program is invalid.' using errcode = '22023'; end if;
  raise;
end; $$;

create or replace function public.session_recurrence_is_valid(p_recurrence jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare v_frequency text := p_recurrence->>'frequency'; v_interval integer := coalesce((p_recurrence->>'interval')::integer, 1); v_max integer := coalesce((p_recurrence->>'max_occurrences')::integer, 0); v_day text;
begin
  if coalesce(p_recurrence, '{}'::jsonb) = '{}'::jsonb then return true; end if;
  if jsonb_typeof(p_recurrence) <> 'object' or v_frequency not in ('weekly','monthly','once') or v_interval not between 1 and 12 or v_max not between 1 and 52 then return false; end if;
  if p_recurrence ? 'weekdays' then
    if jsonb_typeof(p_recurrence->'weekdays') <> 'array' or jsonb_array_length(p_recurrence->'weekdays') > 7 then return false; end if;
    for v_day in select value::text from jsonb_array_elements_text(p_recurrence->'weekdays') loop
      if v_day not in ('monday','tuesday','wednesday','thursday','friday','saturday','sunday') then return false; end if;
    end loop;
  end if;
  if p_recurrence ? 'start_time' and ((p_recurrence->>'start_time') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then return false; end if;
  if p_recurrence ? 'end_time' and ((p_recurrence->>'end_time') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then return false; end if;
  if p_recurrence ? 'start_time' and p_recurrence ? 'end_time' and (p_recurrence->>'start_time') >= (p_recurrence->>'end_time') then return false; end if;
  return true;
exception when others then return false;
end; $$;

create or replace function public.session_validate_payload(p_payload jsonb) returns void language plpgsql set search_path = '' as $$
begin
  if (nullif(pg_catalog.btrim(p_payload->>'slug'),'') is not null and pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')) !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$') or pg_catalog.char_length(coalesce(p_payload->>'title_en','')) not between 1 and 200 or pg_catalog.char_length(coalesce(p_payload->>'title_zh','')) not between 1 and 200 or not public.session_recurrence_is_valid(coalesce(p_payload->'recurrence','{}'::jsonb)) then raise exception 'Session is invalid.' using errcode = '22023'; end if;
  if (p_payload->>'starts_on') is not null and (p_payload->>'ends_on') is not null and (p_payload->>'starts_on')::date > (p_payload->>'ends_on')::date then raise exception 'Session dates are invalid.' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_payload->'location_ids','[]'::jsonb)) <> 'array' then raise exception 'Session locations are invalid.' using errcode = '22023'; end if;
end; $$;

create or replace function public.provider_create_session(p_program_id uuid, p_payload jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_provider uuid; v_location uuid; v_slug text;
begin
  select provider_id into v_provider from public.programs where id = p_program_id; if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode = '42501'; end if; perform public.session_validate_payload(p_payload);
  v_slug := coalesce(nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), ''), 'session-' || pg_catalog.substr(pg_catalog.md5(coalesce(p_payload->>'title_en','') || coalesce(p_payload->>'title_zh','') || p_program_id::text), 1, 12));
  insert into public.sessions(program_id,slug,title_en,title_zh,term_en,term_zh,starts_on,ends_on,recurrence) values (p_program_id,v_slug,pg_catalog.btrim(p_payload->>'title_en'),pg_catalog.btrim(p_payload->>'title_zh'),nullif(p_payload->>'term_en',''),nullif(p_payload->>'term_zh',''),nullif(p_payload->>'starts_on','')::date,nullif(p_payload->>'ends_on','')::date,coalesce(p_payload->'recurrence','{}'::jsonb)) returning id into v_id;
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop if not exists(select 1 from public.locations where id=v_location and provider_id=v_provider) then raise exception 'Location must belong to the Provider.' using errcode='22023'; end if; insert into public.session_locations values(v_id,v_location); end loop; return v_id;
exception when others then if sqlstate in ('22023','22P02','22003') then raise exception 'Session is invalid.' using errcode='22023'; end if; raise;
end; $$;

create or replace function public.provider_update_session(p_session_id uuid,p_payload jsonb,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid; v_location uuid; v_slug text;
begin
  select p.provider_id, s.slug into v_provider, v_slug from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id for update; if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if; if not exists(select 1 from public.sessions where id=p_session_id and updated_at=p_expected_updated_at) then raise exception 'Session changed.' using errcode='40001'; end if; perform public.session_validate_payload(p_payload);
  update public.sessions set slug=coalesce(nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), ''), v_slug),title_en=pg_catalog.btrim(p_payload->>'title_en'),title_zh=pg_catalog.btrim(p_payload->>'title_zh'),term_en=nullif(p_payload->>'term_en',''),term_zh=nullif(p_payload->>'term_zh',''),starts_on=nullif(p_payload->>'starts_on','')::date,ends_on=nullif(p_payload->>'ends_on','')::date,recurrence=coalesce(p_payload->'recurrence','{}'::jsonb) where id=p_session_id; delete from public.session_locations where session_id=p_session_id;
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop if not exists(select 1 from public.locations where id=v_location and provider_id=v_provider) then raise exception 'Location must belong to the Provider.' using errcode='22023'; end if; insert into public.session_locations values(p_session_id,v_location); end loop;
exception when others then if sqlstate in ('22023','22P02','22003') then raise exception 'Session is invalid.' using errcode='22023'; end if; raise;
end; $$;
