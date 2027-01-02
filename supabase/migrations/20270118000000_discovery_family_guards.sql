create or replace function public.public_list_discoverable_programs(p_query text default null, p_category text default null, p_locality text default null, p_page integer default 1)
returns table (id uuid, provider_id uuid, provider_slug text, provider_name_en text, provider_name_zh text, activity_category_id uuid, category_name_en text, category_name_zh text, title_en text, title_zh text, short_description_en text, short_description_zh text, media jsonb, locality text) language sql stable security definer set search_path = '' as $$
  select p.id, p.provider_id, pr.slug, pr.name, pr.name_zh, p.activity_category_id, c.name_en, c.name_zh, p.title_en, p.title_zh, p.short_description_en, p.short_description_zh, p.media, nullif(string_agg(distinct l.city, ', ' order by l.city), '')
  from public.programs p join public.providers pr on pr.id = p.provider_id join public.activity_categories c on c.id = p.activity_category_id left join public.program_locations pl on pl.program_id = p.id left join public.locations l on l.id = pl.location_id and l.status = 'active'
  where p.status = 'published' and pr.status = 'active' and c.status = 'active' and (nullif(pg_catalog.btrim(p_query),'') is null or p.title_en ilike '%' || pg_catalog.btrim(p_query) || '%' or p.title_zh ilike '%' || pg_catalog.btrim(p_query) || '%' or p.short_description_en ilike '%' || pg_catalog.btrim(p_query) || '%' or p.short_description_zh ilike '%' || pg_catalog.btrim(p_query) || '%') and (nullif(pg_catalog.btrim(p_category),'') is null or c.slug = pg_catalog.lower(pg_catalog.btrim(p_category)) or c.name_en = pg_catalog.btrim(p_category) or c.name_zh = pg_catalog.btrim(p_category)) and (nullif(pg_catalog.btrim(p_locality),'') is null or l.city = p_locality)
  group by p.id, pr.slug, pr.name, pr.name_zh, c.name_en, c.name_zh
  order by p.updated_at desc, p.id limit 24 offset greatest(coalesce(p_page,1)-1,0)*24;
$$;

-- Preserve existing lower bound and nullable year. Check new writes in the launch market's zone.
create function public.validate_child_birth_year() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.birth_year > extract(year from statement_timestamp() at time zone 'America/Toronto') then
    raise exception 'Invalid birth year' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_child_birth_year() from public, anon, authenticated;
create trigger validate_child_birth_year before insert or update on public.family_children
for each row execute function public.validate_child_birth_year();
-- Replace the static upper bound only after the write guard is installed.
alter table public.family_children add constraint family_children_birth_year_min check (birth_year >= 1990) not valid;
alter table public.family_children validate constraint family_children_birth_year_min;
alter table public.family_children drop constraint family_children_birth_year_check;
