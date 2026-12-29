-- Run after test-merchant-journey on disposable fixtures only.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 learner public.enrollments; sibling public.enrollments; original public.enrollments; u uuid; other uuid; rev text; capacity_before int; target uuid; result public.enrollments; q record;
begin
 select id into strict u from auth.users where email='mer-check-parent@example.org';
 select id into strict other from auth.users where email='mer-check-second@example.org';
 select e.* into strict learner from public.enrollments e join public.family_children c on c.id=e.child_id where c.profile_id=u and c.display_name='River' and e.status='confirmed';
 select e.* into strict sibling from public.enrollments e join public.family_children c on c.id=e.child_id where c.profile_id=u and c.display_name='Sky' and e.status='confirmed';
 select e.* into strict original from public.enrollments e join public.student_learning r on r.enrollment_id=e.id where r.replacement=learner.id and r.state='made_up';
 assert learner.occurrence_id=sibling.occurrence_id and original.status='cancelled';
 -- Exercise pre-class writes in the rollback-only fixture.
 update public.occurrences set status='scheduled' where id=sibling.occurrence_id;
 -- Do not depend on the time of day that the browser suite finished.
 if (select starts_at<=now() from public.occurrences where id=sibling.occurrence_id) then
  update public.lesson_attendance set mark='unmarked' where enrollment_id=learner.id;
  update public.occurrences set starts_at=now()+interval '6 days',ends_at=now()+interval '6 days 1 hour' where id=sibling.occurrence_id;
  update public.lesson_attendance set mark='present' where enrollment_id=learner.id;
 end if;
 perform set_config('request.jwt.claim.sub',other::text,true);
 assert not exists(select from public.student_board('family') x where x->>'id'=learner.id::text);
 assert not exists(select from public.student_board('teacher') x);
 begin
 perform public.student_action(learner.id,'feedback','','test');
 raise exception 'Unauthorized feedback';
 exception when insufficient_privilege then null;end;
 begin
 perform public.student_action(sibling.id,'request','');
 raise exception 'Unauthorized leave';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 assert (select count(*) from public.student_board('family') x where x->>'feedback' is not null)=1;
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=sibling.id::text;
 perform public.student_action(sibling.id,'request',rev);
 begin
 perform public.student_action(sibling.id,'withdraw',rev);
 raise exception 'Stale write accepted';
 exception when serialization_failure then null;end;
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=sibling.id::text;
 perform public.student_action(sibling.id,'withdraw',rev);
 begin
 delete from public.family_children where id=learner.child_id;
 raise exception 'History lost';
 exception when foreign_key_violation then null;end;
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=sibling.id::text;
 perform public.student_action(sibling.id,'request',rev);
 perform set_config('request.jwt.claim.sub',(select id::text from auth.users where email='mer-check-claim@example.org'),true);
 select x->>'token' into strict rev from public.student_board('office',sibling.provider_id) x where x->>'id'=sibling.id::text;
 perform public.student_action(sibling.id,'decline',rev);
 assert (select status from public.enrollments where id=sibling.id)='confirmed';
 perform set_config('request.jwt.claim.sub',u::text,true);
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=sibling.id::text and x->>'state'='declined';
 perform set_config('request.jwt.claim.sub',(select id::text from auth.users where email='mer-check-substitute@example.org'),true);
 assert not exists(select from public.student_board('teacher') x where x->>'id'=sibling.id::text);
 begin
 perform public.student_action(sibling.id,'feedback',rev,'Wrong child');
 raise exception 'Feedback without attendance';
 exception when raise_exception then if sqlerrm<>'Attendance required' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 target:=original.occurrence_id;
 select * into strict q from public.enrollment_quote(target);
 result:=public.submit_reviewed_enrollment(gen_random_uuid(),target,learner.child_id::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
 select confirmed_count into capacity_before from public.occurrence_inventory where occurrence_id=target;
 begin
 perform public.submit_reviewed_enrollment(gen_random_uuid(),target,learner.child_id::text,1,'',0,q.currency,q.starts_at,q.ends_at,false);
 raise exception 'Double booking';
 exception when unique_violation then null;end;
 assert (select confirmed_count from public.occurrence_inventory where occurrence_id=target)=capacity_before;
 update public.occurrence_inventory set capacity=confirmed_count where occurrence_id=target;
 select x->>'token' into strict rev from public.student_board('family') x where x->>'id'=sibling.id::text;
 begin
 perform public.student_action(sibling.id,'transfer',rev,target::text||'|'||(select updated_at::text from public.occurrences where id=target));
 raise exception 'Overbooking';
 exception when raise_exception then if sqlerrm<>'Review changed' then raise;end if;end;
 assert (select status from public.enrollments where id=sibling.id)='confirmed';
end $$;
rollback;
