-- Disposable fixture only, after test-claims-journey.mjs. Changes roll back.
begin;
do $test$
declare
  campus_record public.campus_students;
  owner_id uuid; intended uuid; wrong_child uuid; own_child uuid;
  fixture text; invitation text; ver text;
begin
  if has_table_privilege('authenticated','public.campus_people','select')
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
end $test$;
rollback;
