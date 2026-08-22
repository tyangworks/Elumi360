-- TASK-027 stabilization: aliases remain private but can normalize public search.

create function public.public_activity_category_alias_matches(
  p_category_id uuid,
  p_query_pattern text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.taxonomy_aliases
    where activity_category_id = p_category_id
      and normalized_alias like p_query_pattern escape chr(92)
  );
$$;
revoke all on function public.public_activity_category_alias_matches(uuid, text) from public, anon, authenticated;
grant execute on function public.public_activity_category_alias_matches(uuid, text) to anon, authenticated;

drop function public.search_public_providers(text, text, text, integer, integer);
create function public.search_public_providers(
  p_query text default '',
  p_category text default '',
  p_locality text default '',
  p_page integer default 1,
  p_page_size integer default 12
)
returns table (
  id uuid, slug text, name text, alternate_name text, name_zh text,
  description text, description_zh text, category text, category_zh text,
  activity_types text[], audience_age_min smallint, audience_age_max smallint,
  locality text, region text, service_area text, public_address text,
  public_phone text, public_email text, website_url text, social_links jsonb,
  logo_url text, cover_image_url text, status public.provider_status,
  created_at timestamptz, updated_at timestamptz, relevance_score integer,
  has_next_page boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
with normalized as (
  select left(btrim(coalesce(p_query, '')), 80) query_text,
    left(btrim(coalesce(p_category, '')), 120) category_filter,
    left(btrim(coalesce(p_locality, '')), 160) locality_filter,
    greatest(1, least(coalesce(p_page, 1), 1000)) page_number,
    least(greatest(coalesce(p_page_size, 12), 1), 50) page_size
), prepared as (
  select n.*,
    '%' || replace(replace(replace(lower(query_text), chr(92), chr(92) || chr(92)), '%', chr(92) || '%'), '_', chr(92) || '_') || '%' query_pattern
  from normalized n
), ranked as (
  select p.*,
    case when n.query_text = '' then 0
      when lower(p.name) = lower(n.query_text) then 10000
      when left(lower(p.name), char_length(n.query_text)) = lower(n.query_text) then 9000
      when lower(p.name) like n.query_pattern escape chr(92) then 8000
      when lower(p.slug) like n.query_pattern escape chr(92) then 7000
      when exists (
        select 1 from public.provider_activity_categories pac
        join public.activity_categories c on c.id = pac.activity_category_id
        where pac.provider_id = p.id and c.status = 'active'
          and (lower(c.name_en) like n.query_pattern escape chr(92)
            or lower(c.name_zh) like n.query_pattern escape chr(92)
            or c.slug like n.query_pattern escape chr(92)
            or public.public_activity_category_alias_matches(c.id, n.query_pattern)
          )
      ) then 6500
      when lower(coalesce(p.category, '')) like n.query_pattern escape chr(92) then 6000
      when lower(coalesce(p.locality, '')) like n.query_pattern escape chr(92) then 5000
      when lower(coalesce(p.description, '')) like n.query_pattern escape chr(92) then 4000
      else 0 end
      + case when p.name_zh is not null then 2 else 0 end
      + case when p.description_zh is not null then 1 else 0 end
      + case when p.description is not null then 4 else 0 end
      + case when p.category is not null then 3 else 0 end
      + case when p.locality is not null then 2 else 0 end
      + case when p.website_url is not null then 1 else 0 end score,
    (case when p.description is not null then 4 else 0 end
      + case when p.category is not null then 3 else 0 end
      + case when p.locality is not null then 2 else 0 end
      + case when p.website_url is not null then 1 else 0 end) completeness
  from public.providers p cross join prepared n
  where p.status = 'active'::public.provider_status
    and (
      n.category_filter = ''
      or lower(coalesce(p.category, '')) = lower(n.category_filter)
      or exists (
        select 1 from public.provider_activity_categories pac
        join public.activity_categories c on c.id = pac.activity_category_id
        where pac.provider_id = p.id and c.status = 'active'
          and (lower(c.slug) = lower(n.category_filter)
            or lower(c.name_en) = lower(n.category_filter)
            or lower(c.name_zh) = lower(n.category_filter))
      )
    )
    and (n.locality_filter = '' or lower(coalesce(p.locality, '')) = lower(n.locality_filter))
    and (
      n.query_text = ''
      or lower(p.name) like n.query_pattern escape chr(92)
      or lower(p.slug) like n.query_pattern escape chr(92)
      or lower(coalesce(p.alternate_name, '')) like n.query_pattern escape chr(92)
      or lower(coalesce(p.name_zh, '')) like n.query_pattern escape chr(92)
      or lower(coalesce(p.category, '')) like n.query_pattern escape chr(92)
      or lower(coalesce(p.category_zh, '')) like n.query_pattern escape chr(92)
      or lower(coalesce(p.locality, '')) like n.query_pattern escape chr(92)
      or lower(coalesce(p.description, '')) like n.query_pattern escape chr(92)
      or lower(coalesce(p.description_zh, '')) like n.query_pattern escape chr(92)
      or exists (
        select 1 from public.provider_activity_categories pac
        join public.activity_categories c on c.id = pac.activity_category_id
        where pac.provider_id = p.id and c.status = 'active'
          and (
            lower(c.name_en) like n.query_pattern escape chr(92)
            or lower(c.name_zh) like n.query_pattern escape chr(92)
            or c.slug like n.query_pattern escape chr(92)
            or public.public_activity_category_alias_matches(c.id, n.query_pattern)
          )
      )
    )
), numbered as (
  select ranked.*, n.page_number, n.page_size,
    row_number() over (order by score desc, completeness desc, lower(name), lower(slug), id) result_position,
    count(*) over () > ((n.page_number - 1) * n.page_size + n.page_size) has_more
  from ranked cross join prepared n
)
select id, slug, name, alternate_name, name_zh, description, description_zh,
  category, category_zh, activity_types, audience_age_min, audience_age_max,
  locality, region, service_area, public_address, public_phone, public_email,
  website_url, social_links, logo_url, cover_image_url, status, created_at,
  updated_at, score::integer, has_more
from numbered
where result_position > ((page_number - 1) * page_size)
  and result_position <= ((page_number - 1) * page_size + page_size + 1)
order by result_position;
$$;

revoke all on function public.search_public_providers(text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.search_public_providers(text, text, text, integer, integer) to anon, authenticated;
