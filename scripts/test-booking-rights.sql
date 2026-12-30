-- Only run against the disposable journey fixture. All changes roll back.
begin;
do $check$
declare
 r public.campus_students; kid uuid; uid uuid; manager uuid; principal text;
 old_slot uuid; new_slot uuid; selected jsonb; hold jsonb; target_time timestamptz; before_balance int; other_id uuid; other_user uuid;
begin
 if has_table_privilege('authenticated','public.campus_queue','select')
 or has_table_privilege('authenticated','public.campus_releases','insert')
 or has_function_privilege('anon','public.campus_statement(uuid,boolean)','execute')
 or has_function_privilege('authenticated','public.take_campus_seat(uuid,uuid,timestamptz,text)','execute')
 then raise exception 'Grant violation';end if;
 select s.* into strict r from public.campus_students s join public.providers p on p.id=s.org
 where s.code ~ '^ID[a-f0-9]{8}$' and p.slug='academy-'||substr(s.code,3)
 and exists(select from public.campus_students v where v.org=s.org and v.code='SECOND'||s.code and v.credits=4)
 and exists(select from public.campus_log h where h.student=s.id and h.action='transfer') limit 1;
 principal:='claim-check-'||substr(r.code,3);
 select u.id,c.id into strict uid,kid from auth.users u join public.family_children c on c.profile_id=u.id where u.email=principal||'-parent@example.org';
 select id into strict manager from auth.users where email=principal||'-owner@example.org';
 update public.campus_people set child=kid,recipient=uid where id=r.person;
 select o.id into strict old_slot from public.campus_options opt join public.occurrences o on o.id=opt.slot where opt.student=r.id and o.starts_at>now() and o.session_id=r.class_id order by o.starts_at limit 1;
 select o.id,o.starts_at into strict new_slot,target_time from public.campus_options opt join public.occurrences o on o.id=opt.slot where opt.student=r.id and o.starts_at>now() and o.session_id=r.class_id order by o.starts_at offset 1 limit 1;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 before_balance:=r.credits;
 perform public.reserve_imported(r.id,old_slot,(select starts_at from public.occurrences where id=old_slot));
 selected:=public.campus_statement(r.id,false)->'entries'->0;
 if selected->>'slot'<>old_slot::text then raise exception 'Unexpected booking';end if;
 hold:=selected||jsonb_build_object('action','cancel');
 update public.campus_entries set cancel_policy='{"allow_cancel":false}' where student=r.id and slot=old_slot;
 begin
 perform public.manage_campus_booking(r.id,hold);
 raise exception 'Cancellation disabled';
 exception when sqlstate 'P0025' then null;end;
 update public.campus_entries set cancel_policy='{"cancel_hours":8760}' where student=r.id and slot=old_slot;
 begin
 perform public.manage_campus_booking(r.id,hold);
 raise exception 'Late cancellation';
 exception when sqlstate 'P0025' then null;end;
 update public.campus_entries set cancel_policy='{}' where student=r.id and slot=old_slot;
 perform set_config('request.jwt.claim.sub',manager::text,true);
 perform public.campus_change(r.campus,r.class_id,'import',jsonb_build_array(jsonb_build_object('code','EXTRA'||r.code,'label','Extra','credits',1)));
 insert into public.campus_entries(student,slot,charge_absent)
 select id,new_slot,false from public.campus_students where org=r.org and code='EXTRA'||r.code;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 begin
 perform public.manage_campus_booking(r.id,selected||jsonb_build_object('action','reschedule','target',new_slot,'time',target_time));
 raise exception 'Overbooked';
 exception when sqlstate 'P0031' then null;end;
 if not exists(select from public.campus_entries where slot=old_slot and student=r.id and revision::text=selected->>'version')
 then raise exception 'Original hold lost';end if;
 perform public.manage_campus_booking(r.id,hold);
 perform public.reserve_imported(r.id,old_slot,(select starts_at from public.occurrences where id=old_slot));
 begin
 perform public.manage_campus_booking(r.id,hold);
 raise exception 'Replay released a new booking';
 exception when no_data_found then null;end;
 if (select credits from public.campus_students where id=r.id)<>before_balance then raise exception 'Booking charged attendance';end if;
 if (select count(*) from public.campus_releases where revision=(selected->>'version')::uuid)<>1 then raise exception 'Missing release audit';end if;
 if not exists(select from public.campus_releases h join public.campus_students s on s.id=h.student
 join public.enrollments e on e.id=h.online_id where s.code='SECOND'||r.code and h.reason='merge' and e.status='confirmed')
 then raise exception 'Online booking lost';end if;
 -- A waitlisted family can lose its available credits before promotion.
 select a.recipient into strict other_user from public.campus_people a where a.org=r.org and a.code='SECOND'||r.code;
 select id into strict other_id from public.campus_students where org=r.org and code='SECOND'||r.code;
 perform set_config('request.jwt.claim.sub',manager::text,true);
 perform public.enroll_imported(other_id,(select revision::text from public.campus_students where id=other_id),r.campus,r.class_id,'join',0);
 select id into strict other_id from public.campus_students where org=r.org and code='SECOND'||r.code and class_id=r.class_id;
 insert into public.campus_options(student,slot,charge_absent) values(other_id,old_slot,false);
 perform set_config('request.jwt.claim.sub',other_user::text,true);
 perform public.manage_campus_booking(other_id,jsonb_build_object('action','wait','slot',old_slot,'at',(select starts_at from public.occurrences where id=old_slot)));
 begin
 perform public.manage_campus_booking(r.id,hold);
 raise exception 'Foreign reservation accessed';
 exception when no_data_found then null;end;
 perform set_config('request.jwt.claim.sub',uid::text,true);
 perform public.manage_campus_booking(r.id,(public.campus_statement(r.id,false)->'entries'->0)||jsonb_build_object('action','cancel'));
 if not exists(select from public.campus_log where student=other_id and slot=old_slot and action='skipped')
 or public.campus_space(old_slot)<>1 then raise exception 'Expired eligibility blocked seat';end if;
 update public.campus_students set credits=credits+1 where id=r.id;
 selected:=public.campus_statement(r.id,false);
 if (selected->>'balance')::int-(selected->>'total')::int<>1 then raise exception 'Drift hidden';end if;
end $check$;
rollback;
