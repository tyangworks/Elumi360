-- Disposable journey database, after test-admissions-journey.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 org uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 family uuid; manager uuid; staff uuid; rev text; snapshot jsonb;
begin
 select id into strict family from auth.users where email='mer-check-parent@example.org';
 select id into strict manager from auth.users where email='mer-check-claim@example.org';
 select id into strict staff from auth.users where email='mer-check-staff@example.org';
 assert not has_table_privilege('authenticated','public.family_accounts','select');
 assert not has_function_privilege('authenticated','public.admission_base(uuid)','execute');
 assert not has_function_privilege('authenticated','public.student_board_terms(text,uuid)','execute');
 assert not has_function_privilege('anon','public.route_family(uuid,uuid,text,text,text)','execute');
 perform set_config('request.jwt.claim.sub',manager::text,true);
 snapshot:=public.admission_board(org);
 assert (snapshot->'accounts'->(family::text)->'tags') @> '["Piano","Beginner"]'::jsonb;
 assert exists(select from jsonb_array_elements(snapshot->'renewals') x where x->>'name'='Piano pack' and x->>'added'='3');
 assert exists(select from jsonb_each(snapshot->'records') r where r.value->>'feedback'='Practice rhythm slowly');
 assert exists(select from jsonb_each(snapshot->'records') r where r.value->>'state'='transferred');
 select revision::text into strict rev from family_accounts where family_id=family and provider_id=org;
 begin
 perform route_family(org,family,staff::text,'Piano',rev);
 raise exception 'Removed staff accepted';
 exception when raise_exception then if sqlerrm<>'Inactive member' then raise;end if;end;
 insert into provider_memberships(provider_id,profile_id,role,status) values(org,staff,'staff','active') on conflict(provider_id,profile_id) do update set status='active';
 perform route_family(org,family,staff::text,' Piano，Piano, Beginner',rev);
 assert exists(select from notifications where profile_id=staff and title_en='New family assigned');
 assert (select cardinality(tags)=2 from family_accounts where family_id=family and provider_id=org);
 begin
 perform route_family(org,family,'','lost',rev);
 raise exception 'Stale revision accepted';
 exception when serialization_failure then null;end;
 select revision::text into strict rev from family_accounts where family_id=family and provider_id=org;
 perform set_config('request.jwt.claim.sub',staff::text,true);
 begin
 perform route_family(org,family,manager::text,'abc',rev);
 raise exception 'Staff reassigned lead';
 exception when insufficient_privilege then null;end;
 perform route_family(org,family,staff::text,'Interested',rev);
 update provider_memberships set status='inactive' where provider_id=org and profile_id=staff;
 assert (select assignee is null and tags=array['Interested'] from family_accounts where family_id=family and provider_id=org);
 begin
 perform admission_board(org);
 raise exception 'Former member saw family';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',family::text,true);
 begin
 perform route_family(org,family,'','abc',rev);
 raise exception 'Parent changed CRM';
 exception when insufficient_privilege then null;end;
 assert exists(select from student_board('family') x where (x->>'trial')::boolean and x->>'state'='transferred');
end $$;
rollback;
