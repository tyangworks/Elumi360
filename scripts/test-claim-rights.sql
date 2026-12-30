-- Disposable fixture only, after test-claims-journey.mjs. Changes roll back.
begin;
do $test$
declare
  campus_record public.campus_students;
  owner_id uuid; intended uuid; wrong_child uuid; own_child uuid;
  delegate_id uuid; request_id uuid; class_slot uuid; rev uuid; web_slot uuid; old_start timestamptz;
  fixture text; invitation text; ver text;
begin
  if has_table_privilege('authenticated','public.child_delegates','select')
  or has_table_privilege('authenticated','public.campus_options','insert')
  or has_function_privilege('anon','public.reserve_imported(uuid,uuid,timestamptz)','execute')
  or has_function_privilege('authenticated','public.learning_history(uuid)','execute')
  or has_table_privilege('authenticated','public.campus_people','select')
  or has_function_privilege('anon','public.claim_preview(text)','execute')
  or has_function_privilege('authenticated','public.campus_initial_assignment(uuid,uuid,uuid,uuid,uuid[])','execute')
  then raise exception 'Unexpected privileges';end if;

  select s.* into strict campus_record from public.campus_students s join public.providers p on p.id=s.org
  where s.code ~ '^ID[a-f0-9]{8}$' and p.slug='academy-'||substr(s.code,3)
  and exists(select from public.campus_log h where h.student=s.id and h.action='transfer')
  and exists(select from public.campus_people a where a.id=s.person and a.child is null) limit 1;
  fixture:='claim-check-'||substr(campus_record.code,3);
  select id into strict owner_id from auth.users where email=fixture||'-owner@example.org';
  select u.id,c.id into strict intended,own_child from auth.users u join public.family_children c on c.profile_id=u.id where u.email=fixture||'-parent@example.org';
  select c.id into strict wrong_child from auth.users u join public.family_children c on c.profile_id=u.id where u.email=fixture||'-other@example.org';
  select version::text into strict ver from public.campus_people where id=campus_record.person;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  invitation:=public.family_invitation(campus_record.id,ver,'invite',fixture||'-parent@example.org');
  perform set_config('request.jwt.claim.sub',intended::text,true);
  if public.claim_preview(invitation) is null then raise exception 'Fixture failed';end if;
  begin
    perform public.claim_student(invitation,wrong_child);
    raise exception 'Foreign child linked' using errcode='P0044';
  exception when sqlstate 'P0001' then null;end;
  update public.campus_people set expires=now()-interval '1 second' where id=campus_record.person;
  if public.claim_preview(invitation) is not null then raise exception 'Expired preview';end if;
  begin
    perform public.claim_student(invitation,own_child);
    raise exception 'Expired code accepted';
  exception when no_data_found then null;end;
  update public.campus_people set expires=now()+interval '1 hour' where id=campus_record.person;
  select version::text into strict ver from public.campus_people where id=campus_record.person;
  begin
    perform public.family_invitation(campus_record.id,ver,'revoke','');
    raise exception 'Non-owner revoke';
  exception when no_data_found then null;end;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  perform public.family_invitation(campus_record.id,ver,'revoke','');
  perform set_config('request.jwt.claim.sub',intended::text,true);
  if public.claim_preview(invitation) is not null then raise exception 'Revoked preview';end if;
  begin
    perform public.claim_student(invitation,own_child);
    raise exception 'Revoked code accepted';
  exception when no_data_found then null;end;

  select profile_id into strict delegate_id from public.family_children where id=wrong_child;
  perform public.manage_guardian(own_child,'invite',fixture||'-other@example.org');
  select id into strict request_id from public.child_delegates where child=own_child and member=delegate_id;
  perform set_config('request.jwt.claim.sub',delegate_id::text,true);
  if public.child_access(own_child) then raise exception 'Premature access';end if;
  update public.child_delegates set expires=now()-interval '1 second' where id=request_id;
  begin
    perform public.manage_guardian(request_id,'accept','');
    raise exception 'Expired guardian accepted' using errcode='P0044';
  exception when sqlstate 'P0001' then null;end;
  begin
    perform public.manage_guardian(own_child,'invite',fixture||'-owner@example.org');
    raise exception 'Re-delegation' using errcode='P0044';
  exception when sqlstate 'P0001' then null;end;
  update public.campus_people set child=own_child,recipient=intended where id=campus_record.person;
  select o.slot,e.revision into strict class_slot,rev from public.campus_options o join public.campus_entries e using(student,slot)
    where o.student=campus_record.id and e.mark='late';
  select occurrence_id into strict web_slot from public.enrollments where child_id=own_child;
  select starts_at into strict old_start from public.occurrences where id=class_slot;
  begin
    perform public.correct_imported(campus_record.id,class_slot,rev,'present','Denied');
    raise exception 'Guardian can edit attendance';
  exception when no_data_found then null;end;
  begin
    update public.occurrences set starts_at=old_start,ends_at=old_start+interval '1 hour' where id=web_slot;
    raise exception 'Online reschedule bypass';
  exception when exclusion_violation then null;end;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  if campus_record.credits<>2 or (select sum(delta) from public.campus_log where student=campus_record.id)<>2
    or (select count(*) from public.campus_log where student=campus_record.id and correction_note is not null)<>3
    then raise exception 'Balance or audit mismatch';end if;
  perform public.correct_imported(campus_record.id,class_slot,rev,'absent','Audit');
  begin
    perform public.correct_imported(campus_record.id,class_slot,rev,'present','Stale');
    raise exception 'Stale correction';
  exception when no_data_found then null;end;
end $test$;
rollback;
