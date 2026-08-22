-- Elumi360 local development seed.
-- TASK-003 intentionally contains no business seed rows.
-- Add deterministic INSERT statements as schemas are introduced.
-- Do not add DDL here; schema belongs in migrations.

insert into public.providers (id, slug, name, status)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'alpha-claims-provider',
  'Alpha Claims Provider',
  'active'
)
on conflict (id) do nothing;

insert into public.providers (
  id, slug, name, description, category, locality, website_url, status
)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'maple-arts-studio', 'Maple Arts Studio', 'Creative art workshops for children and families.', 'Arts', 'Toronto', 'https://example.com/maple-arts-studio', 'active'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'north-star-sports', 'North Star Sports', 'Inclusive youth sports programs and skills clinics.', 'Sports', 'North York', 'https://example.com/north-star-sports', 'active'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bright-path-music', 'Bright Path Music', 'Music lessons and ensemble experiences for young learners.', 'Music', 'Scarborough', 'https://example.com/bright-path-music', 'active'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'harbour-family-learning', 'Harbour Family Learning', 'Hands-on learning experiences designed for curious families.', 'Learning', 'Etobicoke', 'https://example.com/harbour-family-learning', 'active'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'cedar-grove-outdoors', 'Cedar Grove Outdoors', 'Nature-based activities that help children explore outdoors.', 'Outdoors', 'Vaughan', 'https://example.com/cedar-grove-outdoors', 'active'),
  ('11111111-1111-4111-8111-111111111111', 'lighthouse-dance', 'Lighthouse Dance', 'Welcoming dance classes for beginners and growing performers.', 'Dance', 'Toronto', 'https://example.com/lighthouse-dance', 'active'),
  ('22222222-2222-4222-8222-222222222222', 'riverstone-robotics', 'Riverstone Robotics 机器人中心', 'Project-based robotics sessions for creative young builders and makers.', 'STEM', 'Markham', 'https://example.com/riverstone-robotics', 'active')
on conflict (id) do update set
  slug = excluded.slug,
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  locality = excluded.locality,
  website_url = excluded.website_url,
  status = excluded.status;

insert into public.provider_types (id, code, slug, name_en, name_zh)
values
  ('66666666-6666-4666-8666-666666666666', 'studio', 'studio', 'Studio', '工作室'),
  ('77777777-7777-4777-8777-777777777777', 'community_center', 'community-center', 'Community center', '社区中心')
on conflict (id) do update set code = excluded.code, slug = excluded.slug, name_en = excluded.name_en, name_zh = excluded.name_zh, status = 'active';

insert into public.activity_categories (id, code, slug, name_en, name_zh, sort_order)
values
  ('88888888-8888-4888-8888-888888888888', 'arts', 'arts', 'Arts', '艺术', 10),
  ('99999999-9999-4999-8999-999999999999', 'sports', 'sports', 'Sports', '体育', 20)
on conflict (id) do update set code = excluded.code, slug = excluded.slug, name_en = excluded.name_en, name_zh = excluded.name_zh, status = 'active';

insert into public.taxonomy_aliases (id, alias, activity_category_id)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab', 'Art classes', '88888888-8888-4888-8888-888888888888')
on conflict (id) do update set alias = excluded.alias, activity_category_id = excluded.activity_category_id, provider_type_id = null;

insert into public.taxonomy_aliases (id, alias, provider_type_id)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaac', 'Creative studio', '66666666-6666-4666-8666-666666666666')
on conflict (id) do update set alias = excluded.alias, provider_type_id = excluded.provider_type_id, activity_category_id = null;

insert into public.provider_provider_types (provider_id, provider_type_id)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '66666666-6666-4666-8666-666666666666'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '77777777-7777-4777-8777-777777777777')
on conflict do nothing;

insert into public.provider_activity_categories (provider_id, activity_category_id)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-8888-4888-8888-888888888888'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '99999999-9999-4999-8999-999999999999')
on conflict do nothing;

update public.providers
set alternate_name = 'Maple Arts',
    name_zh = '枫叶艺术工作室',
    description_zh = '为儿童和家庭提供创意艺术工作坊。',
    category_zh = '艺术',
    activity_types = array['Workshops', 'Classes'],
    audience_age_min = 3,
    audience_age_max = 12,
    region = 'Ontario',
    service_area = 'Toronto and surrounding communities',
    public_address = '123 Fictional Street, Toronto, ON',
    public_phone = '+1 416 555 0100',
    public_email = 'hello@example.com',
    social_links = '{"instagram":"https://example.com/maple-instagram"}'::jsonb
where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

insert into public.providers (
  id, slug, name, description, category, locality, website_url, status
)
values (
  '33333333-3333-4333-8333-333333333333',
  'harbour-import-demo',
  'Harbour Import Demo',
  'Fictional pending import fixture for the local admin review demo.',
  'Learning',
  'Etobicoke',
  'https://example.com/harbour-import-demo',
  'inactive'
)
on conflict (id) do update set status = 'inactive';

insert into public.provider_import_batches (id, source_key, source_run_id, status)
values (
  '44444444-4444-4444-8444-444444444444',
  'task-020-demo-source',
  'task-020-demo-run',
  'review'
)
on conflict (id) do update set status = 'review';

insert into public.provider_import_records (
  id, batch_id, source_record_id, source_url, raw_payload, normalized_slug,
  normalized_name, normalized_description, normalized_category,
  normalized_locality, normalized_website_url, dedupe_key, status,
  validation_errors, provider_id
)
values (
  '55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  'task-020-demo-record',
  'https://example.com/demo-source/harbour-import-demo',
  '{"fixture": "task-020", "fictional": true}'::jsonb,
  'harbour-import-demo',
  'Harbour Import Demo',
  'Fictional pending import fixture for the local admin review demo.',
  'Learning',
  'Etobicoke',
  'https://example.com/harbour-import-demo',
  'task-020-demo-source:harbour-import-demo',
  'pending',
  '[]'::jsonb,
  '33333333-3333-4333-8333-333333333333'
)
on conflict (id) do update set
  status = 'pending',
  provider_id = excluded.provider_id,
  validation_errors = '[]'::jsonb;
