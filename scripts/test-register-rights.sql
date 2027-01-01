-- Disposable six-account journey only.
begin;
do $move$
declare q public.makeup_requests; v text; o public.occurrences; old_count int;
begin
 select x.* into strict q from public.makeup_requests x join public.occurrences z on z.id=x.target where x.state='booked' and z.starts_at>now() limit 1;
 select * into strict o from public.occurrences where id=q.target;
 perform set_config('request.jwt.claim.sub',q.reviewer::text,true);
 select count(*) into old_count from public.notifications where profile_id=q.applicant;
 select extract(epoch from o.updated_at)::text||':'||coalesce((select revision::text from public.lesson_teaching where occurrence_id=o.id),'') into v;
 perform public.manage_lesson(o.id,'move',v,null,to_char(o.starts_at at time zone o.timezone+interval '15 min','YYYY-MM-DD"T"HH24:MI'),to_char(o.ends_at at time zone o.timezone+interval '15 min','YYYY-MM-DD"T"HH24:MI'));
 if (select at_target from public.makeup_requests where id=q.id)<>o.starts_at+interval '15 min' or (select count(*) from public.notifications where profile_id=q.applicant)<=old_count then raise exception 'Move or notification failed';end if;
end $move$;
do $test$
declare slot_id uuid;who uuid; outsider uuid; p jsonb; v text; rows_json jsonb; first_row jsonb; u int; org_id uuid; feedback uuid;
begin
 if has_function_privilege('anon','public.register_write(uuid,text,jsonb)','execute') or has_table_privilege('authenticated','public.lesson_confirmations','insert') or has_table_privilege('authenticated','public.lesson_details','select') then raise exception 'Excess grants';end if;
 select e.slot,s.org into strict slot_id,org_id from public.campus_entries e join public.campus_students s on s.id=e.student join public.occurrences o on o.id=e.slot where s.code like 'ID%' and o.status='cancelled' and exists(select from public.campus_entries z where z.slot=o.id and z.student<>s.id) limit 1;
 select profile_id into strict who from provider_memberships where provider_id=org_id and role='owner';
 select id into strict outsider from auth.users where email like '%-teacher@example.org' limit 1;
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 select id into strict feedback from lesson_details where note is not null limit 1;
 begin perform confirm_lesson(feedback);raise exception 'Unrelated receipt';exception when raise_exception then if sqlerrm<>'Family required' then raise;end if;end;
 if jsonb_array_length(register_data(slot_id,1)->'rows')>0 then raise exception 'Cancelled visible';end if;
 perform set_config('request.jwt.claim.sub',who::text,true);
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) select class_id,campus,now()-interval '12 days',now()-interval '12 days'+interval '1 hour','America/Toronto' from campus_students where org=org_id and code like 'ID%' limit 1 returning id into slot_id;
 insert into campus_entries(student,slot,charge_absent) select s.id,slot_id,false from campus_students s join occurrences o on o.session_id=s.class_id and o.id=slot_id where s.org=org_id and s.code not like 'bench%';
 if not exists(select from jsonb_array_elements(campus_page((select location_id from occurrences where id=slot_id),(select session_id from occurrences where id=slot_id),slot_id::text,'',1,20,'',false)->'slots') x where (x->>'id')::uuid=slot_id) then raise exception 'Historical roster month';end if;
 p:=register_data(slot_id,1); v:=p#>>'{slots,0,token}'; first_row:=p#>'{rows,0}';
 if jsonb_array_length(p->'rows')<>2 then raise exception 'Expected two students';end if;
 select sum(credits) into u from campus_students where org=org_id;
 begin
 perform register_write(slot_id,v,jsonb_build_array(first_row||'{"mark":"late"}'::jsonb,first_row||'{"mark":"late"}'::jsonb));
 raise exception 'Replay accepted';
 exception when no_data_found then null;end;
 if (select sum(credits) from campus_students where org=org_id)<>u then raise exception 'Partial debit';end if;
 rows_json:=jsonb_build_array(first_row||'{"mark":"absent"}'::jsonb,(p#>'{rows,1}')||'{"mark":"present"}'::jsonb);
 perform register_write(slot_id,v,rows_json);
 p:=register_data(slot_id,1);
 perform register_write(slot_id,v,jsonb_build_array((p#>'{rows,1}')||'{"mark":"early"}'::jsonb));
 if (select sum(credits) from campus_students where org=org_id)<>u-1 or not exists(select from lesson_details where slot=slot_id and early) then raise exception 'Early or absence';end if;
end $test$;
do $web$
declare lesson uuid; who uuid; kid uuid; parent_id uuid; obj jsonb; r jsonb; eid uuid; receipt uuid;
begin
 select x.child,x.slot into strict kid,lesson from public.lesson_details x where x.note is not null and x.student is not null limit 1;
 select profile_id into parent_id from public.family_children where id=kid;
 select teacher_id into strict who from public.lesson_teaching where occurrence_id=lesson;
 perform set_config('request.jwt.claim.sub',who::text,true);
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone)
 select session_id,location_id,now()-interval '15 days',now()-interval '15 days'+interval '1 hour',timezone from public.occurrences where id=lesson returning id into lesson;
 select teacher_id into strict who from public.lesson_teaching where occurrence_id=lesson;
 perform set_config('request.jwt.claim.sub',parent_id::text,true);
 insert into public.enrollments(family_profile_id,child_id,provider_id,program_id,session_id,occurrence_id,status)
 select parent_id,kid,g.provider_id,g.id,cl.id,o.id,'confirmed' from public.occurrences o join public.sessions cl on cl.id=o.session_id join public.programs g on g.id=cl.program_id where o.id=lesson returning id into eid;
 perform set_config('request.jwt.claim.sub',who::text,true);
 obj:=register_data(lesson,1); r:=obj#>'{rows,0}';
 if r->>'src' is distinct from 'web' then raise exception 'No online record';end if;
 perform register_write(lesson,obj#>>'{slots,0,token}',jsonb_build_array(r||'{"mark":"present"}'::jsonb));
 obj:=register_data(lesson,1); r:=obj#>'{rows,0}';
 perform register_write(lesson,obj#>>'{slots,0,token}',jsonb_build_array(r||'{"mark":"feedback","note":"Online test"}'::jsonb));
 select id into strict receipt from public.lesson_details where enrollment=eid;
 perform set_config('request.jwt.claim.sub',parent_id::text,true);
 perform confirm_lesson(receipt);perform confirm_lesson(receipt);
 if (select count(*) from public.lesson_confirmations where detail=receipt)<>1 then raise exception 'Duplicate';end if;
 perform set_config('request.jwt.claim.sub',who::text,true);
 r:=work_register(lesson,1,'all','')#>'{rows,0}';
 perform review_mark(lesson,r||'{"action":"request","mark":"unmarked","reason":"Recheck online"}'::jsonb);
 perform set_config('request.jwt.claim.sub',(select profile_id::text from provider_memberships pm join enrollments w on w.provider_id=pm.provider_id where w.id=eid and pm.role='owner' limit 1),true);
 perform review_mark(lesson,r||jsonb_build_object('action','accepted','request',(select id from mark_reviews where entity=eid)));
 if (select mark from lesson_attendance where enrollment_id=eid)<>'unmarked' or not exists(select from lesson_confirmations where detail=receipt) then raise exception 'Online correction lost';end if;
end $web$;
rollback;
