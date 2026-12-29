-- Disposable journey only, after test-merchant-journey.mjs.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 org uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 u uuid; family uuid; other_org uuid; campus_id uuid; report jsonb; item jsonb; lesson uuid; agent uuid; token text; staff uuid;
begin
 select id into strict u from auth.users where email='mer-check-claim@example.org';
 select id into strict family from auth.users where email='mer-check-parent@example.org';
 select id into strict staff from auth.users where email='mer-check-staff@example.org';
 select id into strict other_org from providers where name='Journey Academy';
 assert not has_table_privilege('authenticated','public.instructor_marks','select');
 assert not has_table_privilege('authenticated','public.enrollment_agents','insert');
 assert not has_function_privilege('anon','public.provider_operations(uuid,text,text)','execute');
 perform set_config('request.jwt.claim.sub',family::text,true);
 begin
 perform public.provider_operations(org,'','');
 raise exception 'Parent viewed report';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 begin
 perform public.provider_operations(other_org,'','');
 raise exception 'Cross-organization visibility';
 exception when insufficient_privilege then null;end;
 begin
 perform public.provider_operations(org,'',gen_random_uuid()::text);
 raise exception 'Invalid filter accepted';
 exception when raise_exception then if sqlerrm<>'Invalid campus' then raise;end if;end;
 report:=public.provider_operations(org,'','');
 assert (report->>'converted')::int=1 and (report->>'attended')::int=1 and (report->>'booked')::int=1;
 assert report->'pipeline'='[1,1,1,1,1]'::jsonb;
 assert not has_function_privilege('authenticated','public.operations_month(uuid,text,text)','execute');
 assert (report->>'renewed')::int=7;
 assert (report->'tasks'->>'mine')::int=1;
 assert (select sum((x->>'used')::int) from jsonb_array_elements(report->'classes') x)=3;
 select (x->>'id')::uuid into strict agent from jsonb_array_elements(report->'staff') x where x->>'converted'='1';
 assert agent=u;
 update family_accounts set assignee=null where provider_id=org and family_id=family;
 report:=public.provider_operations(org,'','');
 assert exists(select from jsonb_array_elements(report->'staff') x where x->>'id'=u::text and x->>'converted'='1');
 assert (report->'tasks'->>'mine')::int=0;
 select x into strict item from jsonb_array_elements(report->'classes') x where x->>'en'='Piano pack' and x->>'mark'='present';
 lesson:=(item->>'id')::uuid;token:=item->>'token';
 perform public.mark_instructor(org,lesson,token,'late');
 begin
 perform public.mark_instructor(org,lesson,token,'absent');
 raise exception 'Overwrote newer mark';
 exception when serialization_failure then null;end;
 assert (select mark='late' from instructor_marks where slot=lesson);
 assert (select mark='present' from lesson_attendance a join enrollments e on e.id=a.enrollment_id where e.occurrence_id=lesson);
 select id into strict campus_id from locations where provider_id=org and name='South Campus';
 report:=public.provider_operations(org,'',campus_id::text);
 assert (report->>'converted')::int=0 and (report->>'renewed')::int=7;
 assert jsonb_array_length(public.provider_operations(org,'2020-01','')->'classes')=0;
 insert into provider_memberships(provider_id,profile_id,role,status) values(org,staff,'staff','active')
 on conflict(provider_id,profile_id) do update set status='active';
 perform set_config('request.jwt.claim.sub',staff::text,true);
 assert (public.provider_operations(org,'','')->>'owner')::boolean=false;
 begin
 perform public.mark_instructor(org,lesson,token,'absent');
 raise exception 'Unauthorized correction';
 exception when insufficient_privilege then null;end;
end $$;
rollback;
