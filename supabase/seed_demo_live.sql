-- Elumi360 Live Demo / Test Seed Data (idempotent, Canada/Toronto CAD)
-- Safe to run multiple times in Supabase SQL Editor on the test/staging project.

-- 1. Taxonomy: Provider types & Activity categories
insert into public.provider_types (id, code, slug, name_en, name_zh, status)
values
  ('66666666-6666-4666-8666-666666666666', 'studio', 'studio', 'Studio', '工作室', 'active'),
  ('77777777-7777-4777-8777-777777777777', 'community_center', 'community-center', 'Community center', '社区中心', 'active'),
  ('77777777-7777-4777-8777-777777777778', 'academy', 'academy', 'Academy', '培训学院', 'active')
on conflict (id) do update set
  code = excluded.code, slug = excluded.slug, name_en = excluded.name_en, name_zh = excluded.name_zh, status = 'active';

insert into public.activity_categories (id, code, slug, name_en, name_zh, sort_order, status)
values
  ('88888888-8888-4888-8888-888888888881', 'arts', 'arts', 'Arts', '艺术', 10, 'active'),
  ('88888888-8888-4888-8888-888888888882', 'sports', 'sports', 'Sports', '体育', 20, 'active'),
  ('88888888-8888-4888-8888-888888888883', 'music', 'music', 'Music', '音乐', 30, 'active'),
  ('88888888-8888-4888-8888-888888888884', 'stem', 'stem', 'STEM & Robotics', '科技与机器人', 40, 'active'),
  ('88888888-8888-4888-8888-888888888885', 'dance', 'dance', 'Dance', '舞蹈', 50, 'active'),
  ('88888888-8888-4888-8888-888888888886', 'outdoors', 'outdoors', 'Outdoors', '户外探索', 60, 'active')
on conflict (id) do update set
  code = excluded.code, slug = excluded.slug, name_en = excluded.name_en, name_zh = excluded.name_zh, sort_order = excluded.sort_order, status = 'active';

-- 2. Providers (Toronto / GTA)
insert into public.providers (
  id, slug, name, name_zh, alternate_name, description, description_zh,
  category, category_zh, locality, region, service_area,
  public_address, public_phone, public_email, website_url,
  audience_age_min, audience_age_max, activity_types, status
)
values
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'maple-arts-studio',
    'Maple Arts Studio', '枫叶艺术工作室', 'Maple Arts',
    'Creative art workshops, watercolor, and pottery classes for children and families in downtown Toronto.',
    '位于多伦多市中心，为儿童和家庭提供创意绘画、水彩与陶艺工作坊。',
    'Arts', '艺术', 'Toronto', 'Ontario', 'Downtown Toronto & Midtown',
    '123 Queen St W, Toronto, ON M5H 2M9', '+1 416-555-0101', 'hello@maplearts.example.com', 'https://example.com/maple-arts-studio',
    3, 12, array['Workshops', 'Classes'], 'active'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'north-star-sports',
    'North Star Sports', '北极星青少年体育中心', 'North Star',
    'Inclusive youth basketball, soccer, and multi-sport skills clinics for ages 5–15.',
    '面向 5–15 岁青少年的篮球、足球及综合体能训练营。',
    'Sports', '体育', 'North York', 'Ontario', 'North York & Willowdale',
    '4800 Yonge St, North York, ON M2N 5N2', '+1 416-555-0102', 'info@northstarsports.example.com', 'https://example.com/north-star-sports',
    5, 15, array['Clinics', 'Camps'], 'active'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bright-path-music',
    'Bright Path Music', '启明音乐学院', 'Bright Path',
    'Small-group piano, violin, and ensemble lessons for young learners.',
    '提供小班钢琴、小提琴启蒙与青少年合奏课程。',
    'Music', '音乐', 'Scarborough', 'Ontario', 'Scarborough & East York',
    '2100 Brimley Rd, Scarborough, ON M1S 2B4', '+1 416-555-0103', 'learn@brightpathmusic.example.com', 'https://example.com/bright-path-music',
    4, 16, array['Lessons', 'Ensemble'], 'active'
  ),
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'harbour-family-learning',
    'Harbour Family Learning', '港湾家庭学习空间', 'Harbour Learning',
    'Bilingual reading clubs, creative writing, and weekend family discovery classes.',
    '双语阅读俱乐部、创意写作与周末亲子探索课程。',
    'STEM & Robotics', '科技与机器人', 'Etobicoke', 'Ontario', 'Etobicoke & Mississauga',
    '300 The East Mall, Etobicoke, ON M9B 6B7', '+1 416-555-0104', 'hello@harbourlearning.example.com', 'https://example.com/harbour-family-learning',
    5, 12, array['Clubs', 'Classes'], 'active'
  ),
  (
    'ffffffff-ffff-4fff-8fff-ffffffffffff', 'cedar-grove-outdoors',
    'Cedar Grove Outdoors', '雪松谷户外探索营', 'Cedar Grove',
    'Nature walks, forest school mornings, and seasonal outdoor adventures for curious kids.',
    '森林学校、自然徒步与四季户外探索营活动。',
    'Outdoors', '户外探索', 'Vaughan', 'Ontario', 'Vaughan & Richmond Hill',
    '9000 Bathurst St, Vaughan, ON L4J 8A7', '+1 905-555-0105', 'camp@cedargrove.example.com', 'https://example.com/cedar-grove-outdoors',
    4, 13, array['Forest School', 'Camps'], 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111111', 'lighthouse-dance',
    'Lighthouse Dance', '灯塔舞蹈工作室', 'Lighthouse',
    'Welcoming ballet, hip-hop, and contemporary dance classes for beginners and performers.',
    '面向零基础与进阶学员的芭蕾、街舞与现代舞课程。',
    'Dance', '舞蹈', 'Toronto', 'Ontario', 'Toronto & Beaches',
    '750 Danforth Ave, Toronto, ON M4J 1L5', '+1 416-555-0106', 'studio@lighthousedance.example.com', 'https://example.com/lighthouse-dance',
    4, 16, array['Classes', 'Performance'], 'active'
  ),
  (
    '22222222-2222-4222-8222-222222222222', 'riverstone-robotics',
    'Riverstone Robotics', '河石机器人中心', 'Riverstone',
    'Project-based robotics, LEGO engineering, and Python coding labs for young makers.',
    '以项目为驱动的机器人搭建、乐高工程与 Python 编程实验课。',
    'STEM & Robotics', '科技与机器人', 'Markham', 'Ontario', 'Markham & Unionville',
    '8500 Warden Ave, Markham, ON L6G 1A5', '+1 905-555-0107', 'hello@riverstonerobotics.example.com', 'https://example.com/riverstone-robotics',
    6, 15, array['Labs', 'Camps'], 'active'
  )
on conflict (id) do update set
  name = excluded.name, name_zh = excluded.name_zh, description = excluded.description, description_zh = excluded.description_zh,
  category = excluded.category, category_zh = excluded.category_zh, locality = excluded.locality, region = excluded.region,
  service_area = excluded.service_area, public_address = excluded.public_address, public_phone = excluded.public_phone,
  public_email = excluded.public_email, audience_age_min = excluded.audience_age_min, audience_age_max = excluded.audience_age_max,
  status = 'active';

-- 3. Provider Type & Category join tables
insert into public.provider_provider_types (provider_id, provider_type_id)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '66666666-6666-4666-8666-666666666666'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '77777777-7777-4777-8777-777777777777'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '77777777-7777-4777-8777-777777777778'),
  ('22222222-2222-4222-8222-222222222222', '77777777-7777-4777-8777-777777777778')
on conflict do nothing;

insert into public.provider_activity_categories (provider_id, activity_category_id)
values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-8888-4888-8888-888888888881'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-8888-4888-8888-888888888882'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '88888888-8888-4888-8888-888888888883'),
  ('22222222-2222-4222-8222-222222222222', '88888888-8888-4888-8888-888888888884'),
  ('11111111-1111-4111-8111-111111111111', '88888888-8888-4888-8888-888888888885'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', '88888888-8888-4888-8888-888888888886')
on conflict do nothing;

-- 4. Locations
insert into public.locations (id, provider_id, name, address_line1, city, region, postal_code, country, is_default, status)
values
  ('91000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Queen West Main Studio', '123 Queen St W', 'Toronto', 'Ontario', 'M5H 2M9', 'Canada', true, 'active'),
  ('91000000-0000-4000-8000-000000000002', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'North York Gym A', '4800 Yonge St', 'North York', 'Ontario', 'M2N 5N2', 'Canada', true, 'active'),
  ('91000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'Markham Innovation Lab', '8500 Warden Ave', 'Markham', 'Ontario', 'L6G 1A5', 'Canada', true, 'active'),
  ('91000000-0000-4000-8000-000000000004', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Scarborough Recital Hall', '2100 Brimley Rd', 'Scarborough', 'Ontario', 'M1S 2B4', 'Canada', true, 'active')
on conflict (id) do update set status = 'active';

-- 5. Programs (with CAD prices)
insert into public.programs (
  id, provider_id, activity_category_id, slug, title_en, title_zh,
  short_description_en, short_description_zh, skill_level, age_min, age_max,
  price_cents, currency, status
)
values
  (
    '92000000-0000-4000-8000-000000000001', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '88888888-8888-4888-8888-888888888881',
    'kids-watercolor-weekend', 'Kids Watercolor Weekend Workshop', '儿童水彩周末创意工坊',
    'Hands-on watercolor painting session for ages 5–10 (CAD $45).', '适合 5–10 岁孩子的周末水彩体验课（加元 $45）。',
    'Beginner', 5, 10, 4500, 'CAD', 'published'
  ),
  (
    '92000000-0000-4000-8000-000000000002', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '88888888-8888-4888-8888-888888888882',
    'youth-basketball-clinic', 'Youth Basketball Skills Clinic', '青少年篮球技巧训练课',
    'Dribbling, shooting, and teamwork fundamentals (CAD $60).', '运球、投篮与团队配合基础训练（加元 $60）。',
    'All levels', 7, 13, 6000, 'CAD', 'published'
  ),
  (
    '92000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', '88888888-8888-4888-8888-888888888884',
    'lego-robotics-starter', 'LEGO Robotics Starter Lab', '乐高机器人入门实验课',
    'Build and program your first autonomous robot (CAD $85).', '亲手搭建并编程你的第一台智能机器人（加元 $85）。',
    'Beginner', 6, 12, 8500, 'CAD', 'published'
  ),
  (
    '92000000-0000-4000-8000-000000000004', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '88888888-8888-4888-8888-888888888883',
    'piano-free-trial', 'First Piano Discovery Class (Free Trial)', '钢琴启蒙免费试听课',
    'A friendly 45-minute introduction to piano (Free).', '45 分钟零基础钢琴启蒙体验（免费）。',
    'Beginner', 4, 9, 0, 'CAD', 'published'
  )
on conflict (id) do update set
  price_cents = excluded.price_cents, currency = excluded.currency, status = 'published';

-- 6. Sessions
insert into public.sessions (
  id, program_id, slug, title_en, title_zh, term_en, term_zh,
  starts_on, ends_on, price_cents, currency, status
)
values
  ('93000000-0000-4000-8000-000000000001', '92000000-0000-4000-8000-000000000001', 'winter-sat-am', 'Winter Saturday Morning', '冬季周六上午班', 'Winter 2027', '2027 冬季班', '2027-01-09', '2027-02-27', 4500, 'CAD', 'published'),
  ('93000000-0000-4000-8000-000000000002', '92000000-0000-4000-8000-000000000002', 'winter-sun-pm', 'Winter Sunday Afternoon', '冬季周日下午班', 'Winter 2027', '2027 冬季班', '2027-01-10', '2027-02-28', 6000, 'CAD', 'published'),
  ('93000000-0000-4000-8000-000000000003', '92000000-0000-4000-8000-000000000003', 'winter-robotics-a', 'Winter Robotics Cohort A', '冬季机器人 A 班', 'Winter 2027', '2027 冬季班', '2027-01-16', '2027-03-06', 8500, 'CAD', 'published'),
  ('93000000-0000-4000-8000-000000000004', '92000000-0000-4000-8000-000000000004', 'trial-jan-2027', 'January Trial Sessions', '一月体验班', 'Winter 2027', '2027 冬季班', '2027-01-11', '2027-01-25', 0, 'CAD', 'published')
on conflict (id) do update set
  price_cents = excluded.price_cents, currency = excluded.currency, status = 'published';

-- 6.5 Program & Session Location links (required by occurrences_session_location_fk)
insert into public.program_locations (program_id, location_id)
values
  ('92000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001'),
  ('92000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000002'),
  ('92000000-0000-4000-8000-000000000003', '91000000-0000-4000-8000-000000000003'),
  ('92000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000004')
on conflict do nothing;

insert into public.session_locations (session_id, location_id)
values
  ('93000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001'),
  ('93000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000002'),
  ('93000000-0000-4000-8000-000000000003', '91000000-0000-4000-8000-000000000003'),
  ('93000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000004')
on conflict do nothing;

-- 7. Scheduled Occurrences (America/Toronto)
insert into public.occurrences (
  id, session_id, location_id, starts_at, ends_at, timezone, provenance, status
)
values
  ('94000000-0000-4000-8000-000000000001', '93000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', '2027-01-09T15:00:00Z', '2027-01-09T16:30:00Z', 'America/Toronto', 'manual', 'scheduled'),
  ('94000000-0000-4000-8000-000000000002', '93000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000001', '2027-01-16T15:00:00Z', '2027-01-16T16:30:00Z', 'America/Toronto', 'manual', 'scheduled'),
  ('94000000-0000-4000-8000-000000000003', '93000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000002', '2027-01-10T18:00:00Z', '2027-01-10T19:30:00Z', 'America/Toronto', 'manual', 'scheduled'),
  ('94000000-0000-4000-8000-000000000004', '93000000-0000-4000-8000-000000000003', '91000000-0000-4000-8000-000000000003', '2027-01-16T19:00:00Z', '2027-01-16T21:00:00Z', 'America/Toronto', 'manual', 'scheduled'),
  ('94000000-0000-4000-8000-000000000005', '93000000-0000-4000-8000-000000000004', '91000000-0000-4000-8000-000000000004', '2027-01-11T21:00:00Z', '2027-01-11T21:45:00Z', 'America/Toronto', 'manual', 'scheduled')
on conflict (id) do update set status = 'scheduled';

-- 8. Inventory / Capacity (enables Enroll / 立即报名 button on live site)
insert into public.occurrence_inventory (occurrence_id, capacity, held_count, reserved_count, confirmed_count)
values
  ('94000000-0000-4000-8000-000000000001', 12, 0, 0, 0),
  ('94000000-0000-4000-8000-000000000002', 12, 0, 0, 0),
  ('94000000-0000-4000-8000-000000000003', 16, 0, 0, 0),
  ('94000000-0000-4000-8000-000000000004', 10, 0, 0, 0),
  ('94000000-0000-4000-8000-000000000005', 8, 0, 0, 0)
on conflict (occurrence_id) do update set capacity = excluded.capacity;
