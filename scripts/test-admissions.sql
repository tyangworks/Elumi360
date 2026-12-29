-- Isolated fixture after test-merchant-journey only.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
 org uuid:='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
 family uuid; member_id uuid; b uuid; rev text; staff_id uuid; slot_id uuid;
begin
 select id into strict family from auth.users where email='mer-check-parent@example.org';
 select id into strict member_id from auth.users where email='mer-check-claim@example.org';
 select id into strict staff_id from auth.users where email='mer-check-staff@example.org';
 assert not has_table_privilege('authenticated','public.admission_events','select');
 assert not has_function_privilege('authenticated','public.process_admission_alerts(uuid)','execute');
 assert not has_function_privilege('anon','public.admission_board(uuid)','execute');
 assert not has_column_privilege('authenticated','public.provider_inquiries','family_profile_id','update');
 assert exists(select from cron.job where jobname='elumi-admissions-hourly' and active);
 perform set_config('request.jwt.claim.sub',family::text,true);
 begin
 perform public.admission_board(org);
 raise exception 'Family saw private CRM';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',staff_id::text,true);
 begin
 perform public.renewal_rules(org,'1','5','');
 raise exception 'Non-owner changed reminders';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',member_id::text,true);
 begin
 perform public.admission_followup(org,member_id,'','not a lead','',false,'');
 raise exception 'Unrelated profile accepted';
 exception when insufficient_privilege then null;end;
 select id::text into strict rev from admission_events where provider_id=org and family_id=family order by created_at desc limit 1;
 slot_id:=gen_random_uuid();
 insert into occurrences(id,session_id,location_id,starts_at,ends_at,timezone,status)
 select slot_id,o.session_id,o.location_id,now()+interval '10 days',now()+interval '10 days 1 hour',o.timezone,'scheduled'
 from occurrences o join admission_events a on o.id=a.slot where a.family_id=family and a.provider_id=org order by a.created_at desc limit 1;
 insert into occurrence_inventory(occurrence_id,capacity) values(slot_id,3);
 perform public.admission_followup(org,family,rev,'Another date','',false,slot_id::text);
 select id::text into strict rev from admission_events where slot=slot_id;
 update occurrence_inventory set capacity=1,confirmed_count=1 where occurrence_id=slot_id;
 begin
 perform public.admission_followup(org,family,rev,'Already full','',false,slot_id::text);
 raise exception 'Invited to a full class';
 exception when raise_exception then
 if sqlerrm<>'Slot unavailable' then raise;end if;
 end;
 update occurrence_inventory set capacity=3,confirmed_count=0 where occurrence_id=slot_id;
 begin
 perform public.admission_followup(org,family,rev,'Duplicate invitation','',false,slot_id::text);
 raise exception 'Duplicate accepted';
 exception when unique_violation then null;end;
 assert (select count(*) from notifications where profile_id=family and href='/enroll/'||slot_id)=1;
 perform public.admission_followup(org,family,rev,'Close case','',true,'');
 begin
 perform public.admission_followup(org,family,rev,'Overwrite','',false,'');
 raise exception 'Lost update';
 exception when serialization_failure then null;end;
 assert (select count(*) from notifications where profile_id=family and title_en='Provider replied' and body_en='Piano introduction')=1;
 assert not exists(select from notifications where profile_id=family and title_en='Follow-up due');
 assert exists(select from notifications where profile_id=member_id and title_en='Follow-up due');
 select pack_id into strict b from course_packs p join programs g on g.id=p.program_id where g.slug='piano-pack';
 update renewal_settings set days_left=3 where provider_id=org;
 update course_packs set expires_at=now()+interval '2 days' where pack_id=b;
 perform process_admission_alerts(b);
 perform process_admission_alerts(b);
 assert (select count(*) from notifications where profile_id=family and title_en='Lesson pack expiring soon' and body_en like 'Piper%')=1;
 update course_packs set expires_at=now()-interval '1 minute' where pack_id=b;
 perform process_admission_alerts(b);
 perform process_admission_alerts(b);
 assert (select count(*) from notifications where profile_id=family and title_en='Lesson pack expired' and body_en like 'Piper%')=1;
end $$;
rollback;
