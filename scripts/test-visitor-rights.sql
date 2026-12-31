-- After test-controls-journey and test-visitor-load on an isolated instance only.
begin;
do $test$
declare q public.makeup_requests; pending public.makeup_requests; boss uuid; instructor uuid; lead_id uuid; other_lead uuid; old_units int;
begin
 if has_function_privilege('anon','public.visiting_roll(int)','execute') or has_function_privilege('anon','public.mark_visitor(uuid,uuid)','execute')
 or has_function_privilege('authenticated','public.close_due_exchanges()','execute') or has_function_privilege('authenticated','public.visiting_access(uuid)','execute')
 then raise exception 'Unexpected privileges';end if;
 select x.* into strict q from makeup_requests x join campus_entries e on e.student=x.student and e.slot=x.target and e.mark='unmarked'
 where x.state='booked' and x.at_target>now() order by x.created_at desc limit 1;
 boss:=q.reviewer;
 select teacher_id into strict instructor from lesson_teaching where occurrence_id=q.target;
 select i.accepted_by_profile_id into strict lead_id from campus_leads a join provider_invitations i on i.id=a.invitation_id join occurrences o on o.location_id=i.teacher_location_id where o.id=q.target;
 select i.accepted_by_profile_id into strict other_lead from campus_leads a join provider_invitations i on i.id=a.invitation_id join occurrences o on o.location_id=i.teacher_location_id where o.id=q.source;
 select credits into old_units from campus_students where id=q.student;
 select * into strict pending from makeup_requests where target=q.target and state='approved' limit 1;
 update makeup_requests set created_at=now()-interval '48 hours',state='pending' where id=pending.id;
 perform close_due_exchanges();
 if not exists(select from makeup_requests where id=pending.id and state='pending') then raise exception 'Early expiry';end if;
 update campus_entries set cancel_policy='{"cancel_hours":1000}' where student=pending.student and slot=pending.source;
 perform close_due_exchanges();
 if not exists(select from makeup_requests where id=pending.id and state='withdrawn') or not exists(select from campus_entries where slot=pending.source and student=pending.student)
 then raise exception 'Deadline failed';end if;
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 begin
 perform mark_visitor(q.id,q.target);raise exception 'Early check-in';
 exception when no_data_found then null;end;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 update occurrences set starts_at=now()-interval '6 days',ends_at=now()-interval '6 days'+interval '1 hour' where id=q.target;
 perform close_due_exchanges();
 if exists(select from makeup_requests where target=q.target and state in ('approved','pending')) then raise exception 'Expired target';end if;
 perform set_config('request.jwt.claim.sub',other_lead::text,true);
 begin
 perform mark_visitor(q.id,q.target);raise exception 'Wrong campus';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 update lesson_teaching set leave_pending=true where occurrence_id=q.target;
 begin
 perform mark_visitor(q.id,q.target);raise exception 'Pending leave';
 exception when insufficient_privilege then null;end;
 delete from lesson_teaching where occurrence_id=q.target;
 begin
 perform mark_visitor(q.id,q.target);raise exception 'Assignment removed';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',lead_id::text,true);
 perform mark_visitor(q.id,q.target);
 if (select credits from campus_students where id=q.student)<>old_units-1 or (select count(*) from campus_log where slot=q.target and student=q.student and actor=lead_id and delta=-1)<>1 then raise exception 'Lead attendance failed';end if;
 begin
 perform mark_visitor(q.id,q.target);raise exception 'Replay';
 exception when sqlstate 'P0031' then null;end;
end $test$;
rollback;
