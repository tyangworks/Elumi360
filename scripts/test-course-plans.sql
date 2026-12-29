-- Run on disposable merchant journey data, always rollback.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 org uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd'; manager uuid; parent_user uuid; kid uuid; campus uuid; cat uuid;
 g uuid; s uuid; slot uuid; next_slot uuid; plan jsonb; first_row public.enrollments; base timestamptz:=now()+interval '20 days';
 mode text; payload jsonb; rev uuid; b record; q record; saved uuid; stamp timestamptz;
begin
 select id into strict manager from auth.users where email='mer-check-claim@example.org';
 select id into strict parent_user from auth.users where email='mer-check-parent@example.org';
 select id into strict kid from public.family_children where profile_id=parent_user and display_name='River';
 select id into strict campus from public.locations where provider_id=org and name='North Campus';
 select activity_category_id into strict cat from public.programs where provider_id=org and title_en='Music Lab';
 assert not has_function_privilege('anon','public.save_course_offer(text,uuid,jsonb,timestamptz)','execute');
 assert not has_table_privilege('authenticated','public.course_packs','update');
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 select * into strict b from public.course_balances() where child='River' and course='Music Lab';
 assert b.units=10 and b.used=1 and b.booked=0;
 -- Keep the legacy default absence behavior under test after a merchant opts in to charging.
 perform set_config('request.jwt.claim.sub',manager::text,true);
 perform public.save_booking_rules(org,'{"allow_leave":true,"leave_hours":0,"allow_makeup":true,"allow_cancel":true,"charge_absent":false}', public.read_booking_rules(org)->>'revision');
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 assert not exists(select from public.course_balances(org));
 foreach mode in array array['trial','appointment','series','term','pack'] loop
  payload:=jsonb_build_object('activity_category_id',cat,'title_en','Example '||mode,'title_zh','课程'||mode,'course_kind',mode,'currency','CAD','price_cents',1299,'pack_size',case when mode='pack' then 1 end,'location_ids',jsonb_build_array(campus));
  perform set_config('request.jwt.claim.sub',parent_user::text,true);
  begin
   perform public.save_course_offer('program',org,payload);
   raise exception 'Unauthorized create';
  exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',manager::text,true);
  g:=public.save_course_offer('program',org,payload);
  update public.programs set status='published' where id=g;
  payload:=jsonb_build_object('title_en','Session '||mode,'title_zh','班次'||mode,'price_cents',null,'currency','USD','location_ids',jsonb_build_array(campus));
  s:=public.save_course_offer('session',g,payload);
  update public.sessions set status='published' where id=s returning updated_at into stamp;
  insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,status) values(s,campus,base,base+interval '1 hour','America/Toronto','scheduled') returning id into slot;
  insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,status) values(s,campus,base+interval '1 day',base+interval '1 day 1 hour','America/Toronto','scheduled') returning id into next_slot;
  insert into public.occurrence_inventory(occurrence_id,capacity) values(slot,2),(next_slot,2);
  select * into strict q from public.enrollment_quote(slot);
  assert q.unit_cents=1299 and q.currency='CAD';
  perform public.save_course_offer('session',s,payload||'{"price_cents":0}'::jsonb,stamp);
  assert (select price_cents from public.programs where id=g)=1299;
  assert (select count(*) from public.session_locations where session_id=s)=1;
  perform set_config('request.jwt.claim.sub',parent_user::text,true);
  select * into strict q from public.enrollment_quote(slot);
  assert q.unit_cents=0 and q.currency='USD';
  plan:=public.course_plan(slot);
  assert plan->>'kind'=mode;
  rev:=gen_random_uuid();
  if mode in ('series','term') then
   assert jsonb_array_length(plan->'dates')=2;
   update public.occurrence_inventory set held_count=2 where occurrence_id=next_slot;
   begin
    perform public.book_course_series(slot,rev,kid,'',plan);
    raise exception 'Stale plan accepted';
   exception when raise_exception then if sqlerrm<>'Review changed' then raise;end if;end;
   assert not exists(select from public.enrollments where session_id=s);
   update public.occurrence_inventory set held_count=0 where occurrence_id=next_slot;
   first_row:=public.book_course_series(slot,rev,kid,'',plan);
   assert first_row.status='confirmed';
   assert (public.book_course_series(slot,rev,kid,'',plan)).id=first_row.id;
   assert (select count(*) from public.enrollments where session_id=s)=2;
  else
   first_row:=public.submit_reviewed_enrollment(rev,slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
   assert first_row.status='confirmed';
  end if;
  if mode='pack' then
   set constraints all immediate;
   select * into strict q from public.enrollment_quote(next_slot);
   begin
    perform public.submit_reviewed_enrollment(gen_random_uuid(),next_slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
    raise exception 'Exceeded pack';
   exception when sqlstate 'P0022' then null;end;
   assert (select confirmed_count from public.occurrence_inventory where occurrence_id=next_slot)=0;
   insert into public.lesson_attendance(enrollment_id,mark,recorded_by) values(first_row.id,'present',manager);
   update public.lesson_attendance set mark='late' where enrollment_id=first_row.id;
   select * into strict b from public.course_usage(kid,g);
   assert b.used=1 and b.booked=0;
   update public.lesson_attendance set mark='unmarked' where enrollment_id=first_row.id;
   select * into strict b from public.course_usage(kid,g);
   assert b.used=0 and b.booked=1;
   update public.lesson_attendance set mark='absent' where enrollment_id=first_row.id;
   select * into strict b from public.course_usage(kid,g);
   assert b.used=0 and b.booked=0;
  end if;
  base:=base+interval '3 days';
 end loop;
end $$;
rollback;
