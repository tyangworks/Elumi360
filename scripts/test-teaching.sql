-- Disposable merchant journey database only. The fixture and all actions roll back.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 org uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 owner_user uuid; instructor uuid; outsider uuid; north uuid; south uuid; sid uuid;
 followup uuid; entry uuid; north_inv uuid; south_inv uuid; a uuid; b uuid; c uuid; rev text; n integer;
 ticket text:=gen_random_uuid()::text;
 base timestamptz:=date_trunc('day',now())+interval '21 days 15 hours';
begin
 select id into strict owner_user from auth.users where email='mer-check-claim@example.org';
 select id into strict outsider from auth.users where email='mer-check-new@example.org';
 select id into strict instructor from auth.users where email='mer-check-substitute@example.org';
 select id into strict north from public.locations where provider_id=org and name='North Campus';
 select id into strict south from public.locations where provider_id=org and name='South Campus';
 select id into strict north_inv from public.provider_invitations where provider_id=org and status='accepted' and teacher_location_id=north and accepted_by_profile_id=instructor;
 select s.id into strict sid from public.sessions s join public.programs g on g.id=s.program_id where g.provider_id=org and g.title_en='Music Lab' and s.title_en='Weekend Music';
 insert into public.session_locations(session_id,location_id) values(sid,south) on conflict do nothing;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(sid,north,base,base+interval '1 hour','America/Toronto') returning id into a;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(sid,south,base+interval '30 minutes',base+interval '90 minutes','America/Vancouver') returning id into b;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(sid,south,base+interval '1 hour',base+interval '2 hours','America/Vancouver') returning id into c;
 assert not has_function_privilege('anon','public.manage_lesson(uuid,text,text,uuid,text,text)','execute');
 assert not has_table_privilege('authenticated','public.lesson_teaching','insert');
 assert not has_table_privilege('authenticated','public.lesson_attendance','select');
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 set local role authenticated;
 insert into public.provider_invitations(provider_id,email,token,invited_by_profile_id,teacher_location_id) values(org,'mer-check-substitute@example.org',ticket,owner_user,south) returning id into south_inv;
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 assert public.accept_provider_invitation(ticket)=org;
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=a::text;
 perform public.manage_lesson(a,'assign',rev,north_inv);
 begin
  perform public.manage_lesson(a,'clear',rev);
  raise exception 'Stale request accepted';
 exception when serialization_failure then null; end;
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=b::text;
 begin
  perform public.manage_lesson(b,'assign',rev,north_inv);
  raise exception 'Wrong campus accepted';
 exception when insufficient_privilege then null; end;
 begin
  perform public.manage_lesson(b,'assign',rev,south_inv);
  raise exception 'Cross campus overlap accepted';
 exception when exclusion_violation then null; end;
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=c::text;
 perform public.manage_lesson(c,'assign',rev,south_inv);
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=c::text;
 begin
  perform public.manage_lesson(c,'move',rev,null,to_char((base+interval '30 minutes') at time zone 'America/Vancouver','YYYY-MM-DD"T"HH24:MI'),to_char((base+interval '90 minutes') at time zone 'America/Vancouver','YYYY-MM-DD"T"HH24:MI'));
  raise exception 'Conflicting move accepted';
 exception when exclusion_violation then null; end;
 -- Batch assignment must roll back when even one meeting overlaps.
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=b::text;
 begin
  perform public.manage_lesson(b,'lead',rev,south_inv);
  raise exception 'Conflicting default persisted';
 exception when exclusion_violation then null; end;
 assert not exists(select 1 from public.lesson_board(org) x where x->>'id'=b::text and x->>'lead' is not null);
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=c::text;
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 assert not exists(select 1 from public.lesson_board(org));
 begin
  perform public.manage_lesson(c,'clear',rev);
  raise exception 'Outsider changed lesson';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 assert not exists(select 1 from public.lesson_board(org));
 assert not exists(select 1 from public.lesson_board() x where x->'roster'<>'[]'::jsonb or x->'choices'<>'[]'::jsonb);
 select count(*) into n from public.lesson_board() x where x->>'id' in (a::text,c::text);
 assert n=2;
 begin
  perform public.manage_lesson(c,'present',rev,gen_random_uuid(),'unmarked');
  raise exception 'Teacher marked attendance';
 exception when insufficient_privilege then null; end;
 perform public.manage_lesson(c,'leave',rev);
 select x->>'expected' into strict rev from public.lesson_board() x where x->>'id'=c::text;
 perform public.manage_lesson(c,'withdraw',rev);
 select x->>'expected' into strict rev from public.lesson_board() x where x->>'id'=c::text;
 perform public.manage_lesson(c,'leave',rev);
 perform set_config('request.jwt.claim.sub',owner_user::text,true);
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=c::text;
 perform public.manage_lesson(c,'decline',rev);
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=a::text;
 perform public.manage_lesson(a,'lead',rev,north_inv);
 reset role;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone)
 values(sid,north,base+interval '2 days',base+interval '2 days 1 hour','America/Toronto') returning id into followup;
 assert exists(select 1 from public.lesson_teaching where occurrence_id=followup and teacher_id=instructor and not override_lead);
 select id,occurrence_id into strict entry,followup from public.enrollments where provider_id=org and status='waitlisted';
 set local role authenticated;
 select x->>'expected' into strict rev from public.lesson_board(org) x where x->>'id'=followup::text;
 begin
  perform public.manage_lesson(followup,'present',rev,entry,'unmarked');
  raise exception 'Waitlist attendance accepted';
 exception when raise_exception then if sqlerrm<>'Not confirmed' then raise; end if; end;
 assert public.remove_team_access(org,south_inv,null);
 perform set_config('request.jwt.claim.sub',instructor::text,true);
 assert not exists(select 1 from public.lesson_board() x where x->>'id'=c::text);
end $$;
rollback;
