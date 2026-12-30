-- Use after test-controls-journey against a disposable instance only.
begin;
do $check$
declare
 r public.campus_students; boss uuid; lead_id uuid; parent_id uuid; second public.campus_students;
 req uuid; lesson uuid; when_due timestamptz; hold jsonb; rev uuid;
begin
 if has_table_privilege('authenticated','public.credit_reviews','select')
 or has_table_privilege('authenticated','public.identity_links','update')
 or has_function_privilege('authenticated','public.sweep_campus_offers()','execute')
 or has_function_privilege('anon','public.decide_credits(uuid,jsonb)','execute')
 then raise exception 'Unexpected grants';end if;
 select s.* into strict r from public.campus_students s join public.providers p on p.id=s.org
 where s.code ~ '^ID[a-f0-9]{8}$' and p.slug='academy-'||substr(s.code,3)
 and exists(select from public.campus_students b where b.code='DUP'||s.code and b.org=s.org)
 and not exists(select from public.credit_reviews where student=s.id and decision='pending')
 order by s.credits,s.id limit 1;
 select * into strict second from public.campus_students where code='Q'||r.code and org=r.org;
 select profile_id into strict boss from public.provider_memberships where provider_id=r.org and role='owner';
 select recipient into strict parent_id from public.campus_people where id=r.person;
 select recipient into strict lead_id from public.campus_people where id=second.person;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 update public.campus_students set credits=(select sum(delta) from public.campus_log where student=r.id) where id=r.id;
 perform public.decide_credits(r.id,jsonb_build_object('action','request','version',r.revision,'delta',2,'reason','Verification'));
 select id into strict req from public.credit_reviews where student=r.id and decision='pending';
 begin
 perform public.decide_credits(r.id,jsonb_build_object('action','accepted','id',req));raise exception 'Self approved';
 exception when insufficient_privilege then null;end;
 update public.campus_students set revision=gen_random_uuid() where id=r.id;
 perform set_config('request.jwt.claim.sub',lead_id::text,true);
 begin
 perform public.decide_credits(r.id,jsonb_build_object('action','accepted','id',req));raise exception 'Stale approved';
 exception when serialization_failure then null;end;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 perform public.decide_credits(r.id,jsonb_build_object('action','withdrawn','id',req));
 select revision into rev from public.campus_students where id=r.id;
 begin
 perform public.decide_credits(r.id,jsonb_build_object('action','request','version',rev,'delta',-100,'reason','Invalid'));raise exception 'Overdraw';
 exception when sqlstate 'P0020' then null;end;
 begin
 perform public.group_identity(r.id,jsonb_build_object('action','combine','person',second.person,'version',rev,'reason','Invalid'));
 raise exception 'Linked record merged';exception when no_data_found then null;end;
 perform public.offer_campus(r.campus,r.class_id,jsonb_build_object('start',to_char(now()+interval '95 days','YYYY-MM-DD')||'T14:00','minutes',30,'capacity',1,'grace',10));
 select o.id,o.starts_at into strict lesson,when_due from public.occurrences o where session_id=r.class_id order by starts_at desc limit 1;
 perform set_config('request.jwt.claim.sub',parent_id::text,true);
 perform public.reserve_imported(r.id,lesson,when_due);
 perform set_config('request.jwt.claim.sub',lead_id::text,true);
 perform public.manage_campus_booking(second.id,jsonb_build_object('action','wait','slot',lesson,'at',when_due));
 perform set_config('request.jwt.claim.sub',parent_id::text,true);
 select value into strict hold from jsonb_array_elements(public.campus_statement(r.id,false)->'entries') where value->>'slot'=lesson::text;
 perform public.manage_campus_booking(r.id,hold||jsonb_build_object('action','cancel'));
 if public.campus_space(lesson)<>0 then raise exception 'Offer not held';end if;
 update public.campus_queue set deadline=now()-interval '1 minute' where slot=lesson;
 perform set_config('request.jwt.claim.sub',lead_id::text,true);
 begin
 perform public.manage_campus_booking(second.id,jsonb_build_object('action','confirm','slot',lesson,'at',when_due));
 raise exception 'Expired offer accepted';exception when sqlstate 'P0033' then null;end;
 perform public.sweep_campus_offers();
 if public.campus_space(lesson)<>1 or exists(select from public.campus_queue where slot=lesson) then raise exception 'Offer not released';end if;
end $check$;
rollback;
