-- Only run on a disposable seeded local test database, with -v journey_local=1
\set ON_ERROR_STOP on
\if :journey_local
do $$
declare
  course uuid;
  class_id uuid;
  slot uuid;
  fixture record;
begin
  for fixture in select * from (values
    ('north-star-sports','Free workshop',0),
    ('maple-arts-studio','Paid workshop',1999)
  ) as f(provider_slug,title,price)
  loop
    insert into public.programs(provider_id,activity_category_id,slug,title_en,title_zh,status,price_cents)
      select id,(select id from public.activity_categories limit 1),'journey-workshop',fixture.title,fixture.title,'published',fixture.price
      from public.providers where slug=fixture.provider_slug returning id into strict course;
    insert into public.sessions(program_id,slug,title_en,title_zh,status)
      values(course,'journey-session','Workshop','Workshop','published') returning id into class_id;
    insert into public.occurrences(session_id,starts_at,ends_at,timezone,status)
      values(class_id,now()+interval '2 days',now()+interval '49 hours','UTC','scheduled') returning id into slot;
    insert into public.occurrence_inventory(occurrence_id,capacity) values(slot,100);
  end loop;
end $$;
\endif
