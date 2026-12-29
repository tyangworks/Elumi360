-- Run only on isolated merchant journey fixtures.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 owner_user uuid; parent_user uuid; other uuid; org uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 course uuid; sid uuid; loc uuid; kid uuid; slot uuid; later uuid; near_slot uuid;
 pack public.course_packs; q record; e public.enrollments; short public.enrollments; rev text; terms jsonb;
begin
 select id into strict owner_user from auth.users where email='mer-check-claim@example.org';
 select id into strict parent_user from auth.users where email='mer-check-parent@example.org';
 select id into strict other from auth.users where email='mer-check-second@example.org';
 select id into strict kid from public.family_children where profile_id=parent_user and display_name='Casey';
 select id,program_id into strict sid,course from public.sessions where title_en='Weekend Music';
 select location_id into strict loc from public.session_locations where session_id=sid;
 select * into strict pack from public.course_packs where child_id=kid and program_id=course;
 assert not has_function_privilege('authenticated','public.student_action_internal(uuid,text,text,text)','execute');
 assert not has_function_privilege('authenticated','public.cancel_enrollment_internal(uuid)','execute');
 assert not has_table_privilege('authenticated','public.provider_booking_rules','update');
 assert not has_table_privilege('authenticated','public.pack_changes','insert');
 perform set_config('request.jwt.claim.sub',other::text,true);
 assert public.booking_settings(org) is null;
 assert not exists(select from public.pack_overview(org));
 begin
  perform public.manage_course_pack(pack.pack_id,'gift',5,0,pack.revision);
  raise exception 'Unauthorized gift';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 terms:=public.booking_settings(org);
 assert (terms->>'charge_absent')::boolean and (terms->>'validity_days')::int=60;
 perform public.manage_course_pack(pack.pack_id,'freeze',0,0,pack.revision);
 begin
  perform public.manage_course_pack(pack.pack_id,'gift',2,0,pack.revision);
  raise exception 'Stale adjustment';
 exception when serialization_failure then null;end;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,status) values
 (sid,loc,now()+interval '3 days',now()+interval '3 days 1 hour','America/Toronto','scheduled') returning id into slot;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,status) values
 (sid,loc,now()+interval '20 days',now()+interval '20 days 1 hour','America/Toronto','scheduled') returning id into later;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone,status) values
 (sid,loc,now()+interval '30 minutes',now()+interval '45 minutes','America/Toronto','scheduled') returning id into near_slot;
 insert into public.occurrence_inventory(occurrence_id,capacity) values(slot,2),(later,2),(near_slot,2);
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 select * into strict q from public.enrollment_quote(slot);
 begin
  perform public.submit_reviewed_enrollment(gen_random_uuid(),slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
  raise exception 'Frozen pack allowed';
 exception when sqlstate 'P0023' then null;end;
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 update public.course_packs set frozen_at=now()-interval '2 days' where pack_id=pack.pack_id;
 perform public.manage_course_pack(pack.pack_id,'resume',0,0,(select revision from public.course_packs where pack_id=pack.pack_id));
 assert (select expires_at=pack.expires_at+interval '2 days' from public.course_packs where pack_id=pack.pack_id);
 update public.course_packs set expires_at=now()-interval '1 minute' where pack_id=pack.pack_id;
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 begin
  perform public.submit_reviewed_enrollment(gen_random_uuid(),slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
  raise exception 'Expired pack allowed';
 exception when sqlstate 'P0024' then null;end;
 update public.course_packs set expires_at=q.starts_at where pack_id=pack.pack_id;
 begin
  perform public.submit_reviewed_enrollment(gen_random_uuid(),slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
  raise exception 'Booking beyond expiry';
 exception when sqlstate 'P0024' then null;end;
 assert (select confirmed_count from public.occurrence_inventory where occurrence_id=slot)=0;
 update public.course_packs set expires_at=pack.expires_at where pack_id=pack.pack_id;
 e:=public.submit_reviewed_enrollment(gen_random_uuid(),slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=e.id::text;
 perform public.student_action(e.id,'request',rev);
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 select x->>'token' into strict rev from public.student_board('office',org) x where x->>'id'=e.id::text;
 perform public.student_action(e.id,'approve',rev);
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=e.id::text;
 begin
  perform public.student_action(e.id,'makeup',rev,later::text||'|'||(select updated_at::text from public.occurrences where id=later));
  raise exception 'Makeup window bypass';
 exception when sqlstate 'P0025' then null;end;
 select * into strict q from public.enrollment_quote(near_slot);
 short:=public.submit_reviewed_enrollment(gen_random_uuid(),near_slot,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=short.id::text;
 begin
  perform public.student_action(short.id,'request',rev);
  raise exception 'Late request permitted';
 exception when sqlstate 'P0025' then null;end;
 begin
  perform public.cancel_enrollment(short.id);
  raise exception 'Late cancellation permitted';
 exception when sqlstate 'P0025' then null;end;
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 perform public.save_booking_rules(org,terms||'{"allow_makeup":false}',terms->>'revision');
 terms:=public.booking_settings(org);
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 select * into strict q from public.enrollment_quote(later);
 e:=public.submit_reviewed_enrollment(gen_random_uuid(),later,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=e.id::text;
 perform public.student_action(e.id,'request',rev);
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 select x->>'token' into strict rev from public.student_board('office',org) x where x->>'id'=e.id::text;
 perform public.student_action(e.id,'approve',rev);
 assert exists(select from public.notifications where profile_id=parent_user and title_en='Leave approved without makeup');
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 assert exists(select from public.student_board('family') x where x->>'id'=e.id::text and x->>'canMakeup'='false');
 begin
  perform public.student_action(e.id,'makeup',rev,slot::text||'|'||(select updated_at::text from public.occurrences where id=slot));
  raise exception 'Disabled makeup permitted';
 exception when sqlstate 'P0025' then null;end;
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 perform public.save_booking_rules(org,terms||'{"charge_absent":false,"allow_cancel":false,"allow_leave":false}',terms->>'revision');
 begin
  perform public.save_booking_rules(org,terms,terms->>'revision');
  raise exception 'Stale policy change';
 exception when serialization_failure then null;end;
 insert into public.lesson_attendance(enrollment_id,mark,recorded_by) values(short.id,'absent',owner_user);
 assert (select used=1 and booked=0 from public.course_usage(kid,course));
 update public.lesson_attendance set mark='present' where enrollment_id=short.id;
 assert (select used=1 from public.course_usage(kid,course));
 perform set_config('request.jwt.claim.sub',parent_user::text,true);
 select * into strict q from public.enrollment_quote(later);
 short:=public.submit_reviewed_enrollment(gen_random_uuid(),later,kid::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
 assert (short.booking_rules->>'allow_leave')::boolean=false;
 begin
  perform public.cancel_enrollment(short.id);
  raise exception 'Disabled cancellation permitted';
 exception when sqlstate 'P0025' then null;end;
 insert into public.lesson_attendance(enrollment_id,mark,recorded_by) values(short.id,'absent',owner_user);
 assert (select used=1 and booked=0 from public.course_usage(kid,course));
 set constraints all immediate;
end $$;
rollback;
