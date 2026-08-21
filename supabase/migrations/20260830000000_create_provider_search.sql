create function public.search_public_providers(
  p_query text default '',
  p_category text default '',
  p_locality text default '',
  p_page integer default 1,
  p_page_size integer default 12
)
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  category text,
  locality text,
  website_url text,
  status public.provider_status,
  created_at timestamptz,
  updated_at timestamptz,
  relevance_score integer,
  has_next_page boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
with normalized as (
  select
    pg_catalog.left(pg_catalog.btrim(coalesce(p_query, '')), 80) as query_text,
    pg_catalog.left(pg_catalog.btrim(coalesce(p_category, '')), 120) as category_filter,
    pg_catalog.left(pg_catalog.btrim(coalesce(p_locality, '')), 160) as locality_filter,
    greatest(1, least(coalesce(p_page, 1), 1000)) as page_number,
    least(greatest(coalesce(p_page_size, 12), 1), 50) as page_size
),
prepared as (
  select normalized.*,
    '%' || pg_catalog.replace(
      pg_catalog.replace(
        pg_catalog.replace(pg_catalog.lower(query_text), chr(92), chr(92) || chr(92)),
        '%', chr(92) || '%'
      ),
      '_', chr(92) || '_'
    ) || '%' as query_pattern
  from normalized
),
ranked as (
  select
    p.*,
    case
      when n.query_text = '' then 0
      when pg_catalog.lower(p.name) = pg_catalog.lower(n.query_text) then 10000
      when pg_catalog.left(pg_catalog.lower(p.name), pg_catalog.char_length(n.query_text)) = pg_catalog.lower(n.query_text) then 9000
      when pg_catalog.lower(p.name) like n.query_pattern escape chr(92) then 8000
      when pg_catalog.lower(p.slug) = pg_catalog.lower(n.query_text) then 7500
      when pg_catalog.lower(p.slug) like n.query_pattern escape chr(92) then 7000
      when pg_catalog.lower(coalesce(p.category, '')) like n.query_pattern escape chr(92) then 6000
      when pg_catalog.lower(coalesce(p.locality, '')) like n.query_pattern escape chr(92) then 5000
      when pg_catalog.lower(coalesce(p.description, '')) like n.query_pattern escape chr(92) then 4000
      else 0
    end
    + case when p.description is not null then 4 else 0 end
    + case when p.category is not null then 3 else 0 end
    + case when p.locality is not null then 2 else 0 end
    + case when p.website_url is not null then 1 else 0 end as score,
    (case when p.description is not null then 4 else 0 end
      + case when p.category is not null then 3 else 0 end
      + case when p.locality is not null then 2 else 0 end
      + case when p.website_url is not null then 1 else 0 end) as completeness
  from public.providers p
  cross join prepared n
  where p.status = 'active'::public.provider_status
    and (n.category_filter = '' or pg_catalog.lower(coalesce(p.category, '')) = pg_catalog.lower(n.category_filter))
    and (n.locality_filter = '' or pg_catalog.lower(coalesce(p.locality, '')) = pg_catalog.lower(n.locality_filter))
    and (
      n.query_text = ''
      or pg_catalog.lower(p.name) = pg_catalog.lower(n.query_text)
      or pg_catalog.left(pg_catalog.lower(p.name), pg_catalog.char_length(n.query_text)) = pg_catalog.lower(n.query_text)
      or pg_catalog.lower(p.name) like n.query_pattern escape chr(92)
      or pg_catalog.lower(p.slug) like n.query_pattern escape chr(92)
      or pg_catalog.lower(coalesce(p.category, '')) like n.query_pattern escape chr(92)
      or pg_catalog.lower(coalesce(p.locality, '')) like n.query_pattern escape chr(92)
      or pg_catalog.lower(coalesce(p.description, '')) like n.query_pattern escape chr(92)
    )
),
numbered as (
  select ranked.*, n.page_number, n.page_size, pg_catalog.row_number() over (
    order by score desc, completeness desc,
      pg_catalog.lower(name) asc, pg_catalog.lower(slug) asc, id asc
  ) as result_position,
  pg_catalog.count(*) over () > ((n.page_number - 1) * n.page_size + n.page_size) as has_more
  from ranked
  cross join prepared n
)
select id, slug, name, description, category, locality, website_url, status,
  created_at, updated_at, score::integer, has_more
from numbered
where result_position > ((page_number - 1) * page_size)
  and result_position <= ((page_number - 1) * page_size + page_size + 1)
order by result_position;
$$;

revoke all on function public.search_public_providers(text, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.search_public_providers(text, text, text, integer, integer)
  to anon, authenticated;
