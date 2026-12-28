-- Isolated test database after the merchant journey; every mutation is rolled back.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 own uuid; other_owner uuid; v_campus uuid; other_site uuid; org uuid; instructor uuid; employee uuid; invitation uuid;
 test_token text:=gen_random_uuid()::text;
begin
 select id into strict own from auth.users where email='mer-check-claim@example.org';
 select id into strict other_owner from auth.users where email='mer-check-new@example.org';
 select id into strict instructor from auth.users where email='mer-check-teacher@example.org';
 select id into strict employee from auth.users where email='mer-check-staff@example.org';
 select id,provider_id into strict v_campus,org from public.locations where name='North Campus' and provider_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 select id into strict other_site from public.locations where name='Main studio' and provider_id=(select id from public.providers where name='Journey Academy');
 assert not has_function_privilege('anon','public.my_teaching_schedule()','EXECUTE');
 assert not has_column_privilege('authenticated','public.provider_invitations','status','UPDATE');
 perform set_config('request.jwt.claim.sub',own::text,true);
 set local role authenticated;
 assert not public.remove_team_access(org,null,own);
 begin
  insert into public.provider_invitations(provider_id,email,token,invited_by_profile_id,teacher_location_id) values(org,'new@example.org',test_token,own,other_site);
  raise exception 'Cross-provider campus accepted';
 exception when raise_exception then if sqlerrm<>'Invalid campus' then raise; end if;
 end;
 insert into public.provider_invitations(provider_id,email,token,invited_by_profile_id,teacher_location_id) values(org,'mer-check-teacher@example.org',test_token,own,v_campus) returning id into invitation;
 begin
  insert into public.provider_invitations(provider_id,email,token,invited_by_profile_id,teacher_location_id) values(org,'MER-CHECK-teacher@example.org',gen_random_uuid()::text,own,v_campus);
  raise exception 'Duplicate invitation accepted';
 exception when raise_exception then if sqlerrm<>'Already invited or active' then raise; end if;
 end;
 perform set_config('request.jwt.claim.sub',other_owner::text,true);
 assert not public.remove_team_access(org,invitation,null);
 assert not exists(select 1 from public.provider_invitations where id=invitation);
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 assert public.accept_provider_invitation(test_token)=org;
 assert exists(select 1 from public.my_teaching_schedule() where campus_id=v_campus and course='Music Lab');
 assert not exists(select 1 from public.my_teaching_schedule() where campus_id<>v_campus);
 assert not public.location_is_member(org);
 begin
  perform public.accept_provider_invitation(test_token);
  raise exception 'Replay accepted';
 exception when raise_exception then if sqlerrm<>'Invitation unavailable' then raise; end if;
 end;
 perform set_config('request.jwt.claim.sub',own::text,true);
 assert public.remove_team_access(org,invitation,null);
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 assert not exists(select 1 from public.my_teaching_schedule());
 perform set_config('request.jwt.claim.sub',employee::text,true);
 assert not public.location_is_member(org);
 perform set_config('request.jwt.claim.sub',own::text,true);
 test_token:=gen_random_uuid()::text;
 insert into public.provider_invitations(provider_id,email,token,invited_by_profile_id) values(org,'mer-check-staff@example.org',test_token,own);
 perform set_config('request.jwt.claim.sub',employee::text,true);
 assert public.accept_provider_invitation(test_token)=org;
 assert public.location_is_member(org);
 assert not exists(select 1 from public.provider_invitations where provider_id=org);
 assert not public.remove_team_access(org,null,employee);
 begin
  insert into public.provider_invitations(provider_id,email,token,invited_by_profile_id) values(org,'someone@example.org',gen_random_uuid()::text,employee);
  raise exception 'Staff invited a member';
 exception when raise_exception then if sqlerrm<>'Invalid team invitation' then raise; end if;
 end;
 perform set_config('request.jwt.claim.sub',own::text,true);
 assert public.remove_team_access(org,null,employee);
 perform set_config('request.jwt.claim.sub',employee::text,true);
 assert not public.location_is_member(org);
end $$;
rollback;
