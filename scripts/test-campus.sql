-- Transactional regression cases for disposable fixtures only.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 org_id uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd'; owner_id uuid; mgr uuid; family uuid; north uuid; south uuid;
 class1 uuid; class2 uuid; test_id uuid; inv uuid; existing uuid; lesson uuid; token text; result jsonb;
begin
 select id into strict owner_id from auth.users where email='mer-check-claim@example.org';
 select id into strict family from auth.users where email='mer-check-parent@example.org';
 select id into strict mgr from auth.users where email='mer-check-substitute@example.org';
 select id into strict inv from provider_invitations where accepted_by_profile_id=mgr and provider_id=org_id and status='accepted';
 select id into strict north from locations where provider_id=org_id and name='North Campus';
 select id into strict south from locations where provider_id=org_id and name='South Campus';
 select id into strict class1 from sessions where slug='piano-pack';
 select id into strict class2 from sessions where title_en='Weekend Music';
 select id into strict existing from campus_students where org='dddddddd-dddd-4ddd-8ddd-dddddddddddd' and code='ST00001';
 assert not has_table_privilege('authenticated','public.campus_students','select');
 assert not has_table_privilege('authenticated','public.campus_entries','insert');
 assert not has_function_privilege('anon','public.campus_list()','execute');
 perform set_config('request.jwt.claim.sub',family::text,true);
 assert jsonb_array_length(campus_list())=0;
 perform set_config('request.jwt.claim.sub',mgr::text,true);
 assert allowed_campus(north) is null;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform campus_change(north,class1,'grant',jsonb_build_object('id',inv));
 insert into session_locations(session_id,location_id) values(class2,south) on conflict do nothing;
 perform set_config('request.jwt.claim.sub',mgr::text,true);
 assert jsonb_array_length(campus_list())=1;
 begin
 perform campus_page(south,class2,'','',1,25,'',false);
 raise exception 'Cross-campus read';
 exception when insufficient_privilege then null;end;
 begin
 perform campus_change(north,class1,'grant',jsonb_build_object('id',inv));
 raise exception 'Delegation escalation';
 exception when insufficient_privilege then null;end;
 begin
 perform campus_change(north,class1,'import','[{"code":"A-TEST","label":"Sample","credits":1},{"code":"st00001","label":"Other","credits":2}]');
 raise exception 'Duplicate import';
 exception when unique_violation then null;end;
 assert not exists(select from campus_students where code='A-TEST');
 perform campus_change(north,class1,'import','[{"code":"A-TEST","label":"Sample","credits":1}]');
 select id into strict test_id from campus_students where code='A-TEST';
 begin
 perform campus_move(north,class1,south,class2,array[test_id]);
 raise exception 'Cross-campus move';
 exception when insufficient_privilege then null;end;
 begin
 perform campus_move(north,class1,north,class2,array[test_id,existing]);
 raise exception 'Moved after attendance';
 exception when sqlstate 'P0021' then null;end;
 assert exists(select from campus_students where id=test_id and class_id=class1);
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 assert campus_move(north,class1,south,class2,array[test_id])=1;
 assert exists(select from campus_students where id=test_id and class_id=class2 and campus=south and credits=1);
 select slot,revision::text into strict lesson,token from campus_entries where student=existing;
 assert (select credits=5 from campus_students where id=existing);
 perform campus_change(north,class1,'mark',jsonb_build_object('id',existing,'slot',lesson,'mark','unmarked','revision',token));
 assert (select credits=6 from campus_students where id=existing);
 begin
 perform campus_change(north,class1,'mark',jsonb_build_object('id',existing,'slot',lesson,'mark','present','revision',token));
 raise exception 'Stale mark';
 exception when serialization_failure then null;end;
 result:=campus_page(north,class1,'','ST00001',1,25,'',false);
 assert (result->'rows'->0->>'held')::int=1;
 assert (result->>'used')::int=0 and (result->>'renewed')::int=2;
 assert (campus_summary(org_id,'',north::text)->>'importedRenewed')::int=2;
 assert (campus_summary(org_id,'',south::text)->>'importedRenewed')::int=0;
end $$;
rollback;
