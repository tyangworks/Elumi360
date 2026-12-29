-- Keep existing categories (including retired codes) and add bilingual choices.
insert into public.provider_types(code,slug,name_en,name_zh)
select replace(slug,'-','_'),slug,en,zh from (values
 ('independent-instructor','Independent instructor','独立教师'),
 ('tutoring-centre','Tutoring centre','学科辅导中心'),
 ('sports-club','Sports club','体育俱乐部'),
 ('early-learning-centre','Early learning centre','早教中心'),
 ('camp-provider','Camp provider','营地机构'),
 ('school','School','学校'),
 ('nonprofit','Nonprofit organization','非营利组织'),
 ('online-school','Online learning platform','在线教育平台')
) v(slug,en,zh) where not exists(select 1 from public.provider_types t where t.name_zh=v.zh or lower(t.name_en)=lower(v.en)) on conflict do nothing;
insert into public.activity_categories(code,slug,name_en,name_zh,sort_order)
select replace(slug,'-','_'),slug,en,zh,n from (values
 ('academic-tutoring','Academic tutoring','学科辅导',100),
 ('language-learning','Languages','语言学习',110),
 ('early-learning','Early learning','早期教育',120),
 ('performing-arts','Drama and performance','戏剧与表演',130),
 ('life-skills','Life skills','生活技能',140),
 ('social-development','Social and emotional learning','社交与情绪发展',150),
 ('camps','Holiday and summer camps','假期与夏令营',160),
 ('after-school','After-school care','课后托管',170),
 ('chess-strategy','Chess and strategy','棋类与益智',180)
) v(slug,en,zh,n) where not exists(select 1 from public.activity_categories t where t.name_zh=v.zh or lower(t.name_en)=lower(v.en)) on conflict do nothing;

alter table public.programs add column course_kind text not null default 'single' check(course_kind in ('single','trial','series','term','pack','appointment')),
add column pack_size integer,
add constraint course_unit_count check(case when course_kind='pack' then pack_size is not null and pack_size between 1 and 100000 else pack_size is null end);

-- Updating a price must not delete unchanged campus links (or cascade into class leads).
create or replace function public.provider_update_session(p_session_id uuid,p_payload jsonb,p_expected_updated_at timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare v_provider uuid; v_location uuid; v_slug text;
begin
  select p.provider_id, s.slug into v_provider, v_slug from public.sessions s join public.programs p on p.id=s.program_id where s.id=p_session_id for update; if v_provider is null or not public.location_is_member(v_provider) then raise exception 'Provider membership required.' using errcode='42501'; end if; if not exists(select 1 from public.sessions where id=p_session_id and updated_at=p_expected_updated_at) then raise exception 'Session changed.' using errcode='40001'; end if; perform public.session_validate_payload(p_payload);
  update public.sessions set slug=coalesce(nullif(pg_catalog.lower(pg_catalog.btrim(p_payload->>'slug')), ''), v_slug),title_en=pg_catalog.btrim(p_payload->>'title_en'),title_zh=pg_catalog.btrim(p_payload->>'title_zh'),term_en=nullif(p_payload->>'term_en',''),term_zh=nullif(p_payload->>'term_zh',''),starts_on=nullif(p_payload->>'starts_on','')::date,ends_on=nullif(p_payload->>'ends_on','')::date,recurrence=coalesce(p_payload->'recurrence','{}'::jsonb) where id=p_session_id; delete from public.session_locations where session_id=p_session_id and not (coalesce(p_payload->'location_ids','[]'::jsonb) ? location_id::text);
  for v_location in select value::text::uuid from jsonb_array_elements_text(coalesce(p_payload->'location_ids','[]'::jsonb)) loop if not exists(select 1 from public.locations where id=v_location and provider_id=v_provider) then raise exception 'Location must belong to the Provider.' using errcode='22023'; end if; insert into public.session_locations values(p_session_id,v_location) on conflict do nothing; end loop;
exception when others then if sqlstate in ('22023','22P02','22003') then raise exception 'Session is invalid.' using errcode='22023'; end if; raise;
end; $$;

create function public.save_course_offer(p_scope text,p_id uuid,p_payload jsonb,p_expected timestamptz default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 k text:=p_payload->>'course_kind'; n integer:=(p_payload->>'pack_size')::integer;
 cost integer:=(p_payload->>'price_cents')::integer; cur text:=p_payload->>'currency'; item uuid:=p_id;
begin
 if auth.uid() is null or cur is null or cur not in ('CAD','USD') or not (p_payload ? 'price_cents') then raise exception 'Invalid price' using errcode='22023';end if;
 if p_scope='program' then
   if p_expected is null then item:=public.provider_create_program(p_id,p_payload);
   else perform public.provider_update_program(p_id,p_payload,p_expected);
    if exists(select 1 from public.programs where id=item and course_kind<>k) and exists(select 1 from public.enrollments where program_id=item) then raise exception 'Existing bookings' using errcode='22023';end if;
   end if;
   update public.programs set price_cents=cost,currency=cur,course_kind=k,pack_size=n where id=item;
 elsif p_scope='session' then
   if p_expected is null then item:=public.provider_create_session(p_id,p_payload);
   else perform public.provider_update_session(p_id,p_payload,p_expected);end if;
   update public.sessions set price_cents=cost,currency=cur where id=item;
 else raise exception 'Invalid scope'; end if;
 return item;
end $$;

-- Snapshot the allowance on first confirmed package reservation. Attendance is the
-- source of truth, so corrections never generate a second debit.
create table public.course_packs(
 child_id uuid references public.family_children on delete cascade,
 program_id uuid references public.programs on delete cascade,
 units integer not null check(units>0),
 created_at timestamptz not null default now(),
 primary key(child_id,program_id)
);
alter table public.course_packs enable row level security;
revoke all on public.course_packs from public,anon,authenticated;

create function public.course_usage(p_child uuid,p_program uuid)
returns table(used int,booked int) language sql stable set search_path='' as $$
 select count(*) filter(where a.mark in ('late','present'))::int,
 count(*) filter(where e.status='confirmed' and o.status<>'cancelled' and coalesce(a.mark,'unmarked')='unmarked')::int
 from public.enrollments e join public.occurrences o on o.id=e.occurrence_id
 left join public.lesson_attendance a on a.enrollment_id=e.id
 where e.child_id=p_child and e.program_id=p_program and e.quantity=1
$$;
create function public.reserve_course_unit() returns trigger language plpgsql security definer set search_path='' as $$
declare k text; n int;
begin
 select course_kind,pack_size into k,n from public.programs where id=new.program_id for share;
 if k='pack' then
  if new.child_id is null or new.quantity<>1 then raise exception 'Select a child' using errcode='22023'; end if;
  if new.status='confirmed' then
    insert into public.course_packs(child_id,program_id,units) values(new.child_id,new.program_id,n) on conflict do nothing;
    perform 1 from public.course_packs where child_id=new.child_id and program_id=new.program_id for update;
  end if;
 end if;
 return new;
end $$;
create trigger reserve_course_unit before insert or update of status on public.enrollments
 for each row execute function public.reserve_course_unit();

-- Check the final state so an atomic transfer can reserve before releasing the old place.
create function public.verify_course_units() returns trigger language plpgsql security definer set search_path='' as $$
declare c uuid; g uuid; n int; item record;
begin
 if tg_table_name='occurrences' then
   if old.status<>'cancelled' or new.status='cancelled' then return new;end if;
   for item in select e.child_id,e.program_id,p.units from public.enrollments e join public.course_packs p using(child_id,program_id) where e.occurrence_id=new.id and e.status='confirmed' order by e.child_id for update of p loop
    if exists(select 1 from public.course_usage(item.child_id,item.program_id) where used+booked>item.units) then raise exception 'No credits' using errcode='P0022';end if;
   end loop;
   return new;
 elsif tg_table_name='lesson_attendance' then
  select child_id,program_id into c,g from public.enrollments where id=new.enrollment_id;
 else c:=new.child_id;g:=new.program_id;
 end if;
 select units into n from public.course_packs where child_id=c and program_id=g for update;
 if found and exists(select 1 from public.course_usage(c,g) where used+booked>n) then raise exception 'No credits' using errcode='P0022';end if;
 return new;
end $$;
create constraint trigger check_course_unit after insert or update of status on public.enrollments deferrable initially deferred for each row execute function public.verify_course_units();
create constraint trigger check_attendance_unit after insert or update on public.lesson_attendance deferrable initially deferred for each row execute function public.verify_course_units();
create constraint trigger check_restore_unit after update of status on public.occurrences deferrable initially deferred for each row execute function public.verify_course_units();

create function public.course_balances(p_provider uuid default null)
returns table(child text,tag text,course text,zh text,kind text,units int,used int,booked int,provider text)
language sql stable security definer set search_path='' as $$
 select c.display_name,left(c.id::text,6),p.title_en,p.title_zh,p.course_kind,b.units,x.used,x.booked,v.name
 from (select distinct child_id,program_id from public.enrollments where child_id is not null and quantity=1 and
 ((p_provider is null and family_profile_id=auth.uid()) or (provider_id=p_provider and public.location_is_member(p_provider)))) e
 join public.family_children c on c.id=e.child_id join public.programs p on p.id=e.program_id join public.providers v on v.id=p.provider_id
 left join public.course_packs b using(child_id,program_id) cross join lateral public.course_usage(c.id,p.id) x
 order by c.display_name,p.title_en
$$;

create function public.course_plan(p_slot uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('kind',g.course_kind,'size',g.pack_size,'dates',case when g.course_kind in ('series','term') then
 coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'start',x.starts_at,'end',x.ends_at,'campus',x.location_id,
 'time',to_char(x.starts_at at time zone x.timezone,'YYYY-MM-DD HH24:MI')||' '||x.timezone,
 'available',coalesce(q.remaining>0 and q.unit_cents=0,false)) order by x.starts_at,x.id)
 from public.occurrences x left join lateral public.enrollment_quote(x.id) q on true
 where x.session_id=o.session_id and x.status='scheduled' and x.starts_at>=o.starts_at and x.starts_at>now()
 and x.location_id is not distinct from o.location_id
 and (s.ends_on is null or (x.starts_at at time zone x.timezone)::date<=s.ends_on)
 and (s.starts_on is null or (x.starts_at at time zone x.timezone)::date>=s.starts_on)),'[]'::jsonb) else '[]'::jsonb end)
 from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs g on g.id=s.program_id
 where o.id=p_slot and exists(select 1 from public.enrollment_quote(o.id))
$$;
create function public.book_course_series(p_slot uuid,p_review uuid,p_child uuid,p_notes text,p_plan jsonb)
returns public.enrollments language plpgsql security definer set search_path='' as $$
declare first_booking public.enrollments; b public.enrollments; item record; q record;
begin
 if auth.uid() is null or p_review is null or p_plan is null or p_plan->>'kind' not in ('term','series') or jsonb_array_length(p_plan->'dates')<2 then raise exception 'Invalid series';end if;
 perform 1 from public.family_children where id=p_child and profile_id=auth.uid() for update;
 if not found then raise exception 'Child required' using errcode='42501';end if;
 select * into first_booking from public.enrollments where family_profile_id=auth.uid() and review_id=p_review;
 if found then
  if first_booking.child_id is distinct from p_child or first_booking.occurrence_id<>p_slot then raise exception 'Review changed';end if;
  return first_booking;
 end if;
 perform 1 from public.occurrences where session_id=(select session_id from public.occurrences where id=p_slot) order by id for update;
 if public.course_plan(p_slot) is distinct from p_plan then raise exception 'Review changed';end if;
 for item in select x.* from public.occurrences x join jsonb_array_elements(p_plan->'dates') v on x.id=(v->>'id')::uuid order by x.starts_at,x.id loop
  if exists(select 1 from public.enrollments e join public.occurrences z on z.id=e.occurrence_id where e.child_id=p_child and e.status in ('confirmed','pending_payment','waitlisted') and z.status<>'cancelled' and z.starts_at<item.ends_at and z.ends_at>item.starts_at) then raise exception 'Conflict' using errcode='23P01';end if;
  select * into strict q from public.enrollment_quote(item.id);
  b:=public.submit_reviewed_enrollment(case when item.id=p_slot then p_review else gen_random_uuid() end,item.id,p_child::text,1,p_notes,0,q.currency,item.starts_at,item.ends_at,false);
  if b.status<>'confirmed' then raise exception 'Review changed';end if;
  if item.id=p_slot then first_booking:=b;end if;
 end loop;
 if first_booking.id is null then raise exception 'Review changed';end if;
 return first_booking;
end $$;
revoke all on function public.save_course_offer(text,uuid,jsonb,timestamptz),public.course_usage(uuid,uuid),public.reserve_course_unit(),public.verify_course_units(),public.course_balances(uuid),public.course_plan(uuid),public.book_course_series(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.save_course_offer(text,uuid,jsonb,timestamptz),public.course_balances(uuid),public.course_plan(uuid),public.book_course_series(uuid,uuid,uuid,text,jsonb) to authenticated;
notify pgrst,'reload schema';
