-- Disposable test-controls-journey fixture only. No retained changes.
begin;
do $test$
declare
 prior public.name_checks; r public.campus_students; d public.campus_people; principal uuid; applicant uuid; second uuid; req uuid;
 notice_id uuid; stamp timestamptz; changed uuid; payload jsonb;
begin
 if has_table_privilege('authenticated','public.name_votes','insert')
 or has_table_privilege('authenticated','public.closure_receipts','update')
 or has_function_privilege('anon','public.org_inbox(uuid,text,integer)','execute')
 or has_function_privilege('authenticated','public.statement_before_makeup(uuid,boolean)','execute')
 or has_column_privilege('authenticated','public.notifications','body_en','update')
 then raise exception 'Unexpected privileges';end if;
 select * into strict prior from public.name_checks where state='combined' order by created_at desc limit 1;
 select * into strict r from public.campus_students where id=prior.student;
 select * into strict d from public.campus_people where id=prior.secondary;
 select profile_id into strict principal from public.family_children where id=prior.child;
 select member into strict second from public.child_delegates where child=prior.child and accepted is not null;
 applicant:=prior.owner_id;
 select n.id into strict notice_id from public.closure_receipts rc join public.notifications n on n.id=rc.note
 where rc.student=r.id and n.profile_id=principal and rc.acknowledged is null limit 1;
 perform set_config('request.jwt.claim.sub',second::text,true);
 begin
 perform public.confirm_receipt(notice_id);raise exception 'Receipt impersonation' using errcode='P0044';
 exception when sqlstate 'P0001' then null;end;
 perform set_config('request.jwt.claim.sub',principal::text,true);
 if public.org_inbox(r.org,'history',1)<>'[]'::jsonb then raise exception 'Unauthorized review access';end if;
 update public.notifications set read_at=now() where id=notice_id;
 if exists(select from public.closure_receipts where note=notice_id and acknowledged is not null) then raise exception 'Read acknowledged receipt';end if;
 perform public.confirm_receipt(notice_id);
 select acknowledged into strict stamp from public.closure_receipts where note=notice_id;
 perform public.confirm_receipt(notice_id);
 if stamp is null or stamp is distinct from (select acknowledged from public.closure_receipts where note=notice_id) then raise exception 'Receipt timestamp changed';end if;
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 payload:=jsonb_build_object('action','start','code',d.code,'name','Alternate Learner','reason','Verification');
 perform public.verify_identity(r.id,payload);
 select id into strict req from public.name_checks where secondary=d.id and state='pending';
 perform set_config('request.jwt.claim.sub',principal::text,true);
 perform public.vote_identity(req,true,d.code);
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 begin
 perform public.verify_identity(r.id,jsonb_build_object('action','finish','id',req));
 raise exception 'Incomplete consent';
 exception when sqlstate 'P0034' then null;end;
 perform set_config('request.jwt.claim.sub',second::text,true);
 perform public.vote_identity(req,false,'');
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 begin
 perform public.verify_identity(r.id,jsonb_build_object('action','finish','id',req));
 raise exception 'Rejection ignored';exception when no_data_found then null;end;
 perform public.verify_identity(r.id,payload);
 select id into strict req from public.name_checks where secondary=d.id and state='pending';
 perform set_config('request.jwt.claim.sub',principal::text,true);
 perform public.vote_identity(req,true,d.code);
 perform set_config('request.jwt.claim.sub',second::text,true);
 perform public.vote_identity(req,true,d.code);
 delete from public.child_delegates where child=prior.child and member=second returning id into strict changed;
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 begin
 perform public.verify_identity(r.id,jsonb_build_object('action','finish','id',req));
 raise exception 'Stale family accepted';exception when no_data_found then null;end;
end $test$;
rollback;
