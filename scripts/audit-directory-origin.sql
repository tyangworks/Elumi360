-- Read-only preview based on provider IDs and slugs from seed.sql and seed_demo_live.sql.
-- Matching IDs are candidates for review, never authority to unpublish or delete.
with fixtures(id,slug) as (values
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, 'alpha-claims-provider'),
    ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, 'maple-arts-studio'),
    ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 'north-star-sports'),
    ('dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid, 'bright-path-music'),
    ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid, 'harbour-family-learning'),
    ('ffffffff-ffff-4fff-8fff-ffffffffffff'::uuid, 'cedar-grove-outdoors'),
    ('11111111-1111-4111-8111-111111111111'::uuid, 'lighthouse-dance'),
    ('22222222-2222-4222-8222-222222222222'::uuid, 'riverstone-robotics'),
    ('33333333-3333-4333-8333-333333333333'::uuid, 'harbour-import-demo')
), candidates as (
  select p.id, p.status, case
    when f.id is null then 'manual_review'
    when p.slug=f.slug then 'seed_id_and_slug'
    else 'seed_id_changed_slug'
  end as reason
  from public.providers p left join fixtures f on f.id=p.id
)
select status, reason, count(*) as providers,
  sum((select count(*) from public.programs p where p.provider_id=c.id and p.status='published')) as published_programs
from candidates c group by status,reason order by status,reason;
