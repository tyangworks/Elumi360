-- Isolated completed six-account teacher journey. Changes roll back.
begin;
do $check$
declare d public.lesson_details; org_id uuid; owner_id uuid; other_id uuid; who uuid; payload jsonb; row_data jsonb; req uuid; prev int; reply_count int; ack_count int; msg jsonb;
begin
 if has_table_privilege('authenticated','public.lesson_replies','select') or has_table_privilege('authenticated','public.mark_reviews','insert') or
 has_function_privilege('anon','public.review_mark(uuid,jsonb)','execute') or has_function_privilege('anon','public.lesson_conversation(uuid,int,jsonb)','execute') then raise exception 'Bad grants';end if;
 select x.* into strict d from public.lesson_details x where x.student is not null and x.note is not null order by written_at desc limit 1;
 select org,credits into org_id,prev from public.campus_students where id=d.student;
 select profile_id into strict owner_id from public.provider_memberships where provider_id=org_id and role='owner' limit 1;
 select profile_id into strict other_id from public.provider_memberships where provider_id<>org_id and role='owner' and profile_id<>d.writer and profile_id not in(select public.family_members(d.child)) limit 1;
 perform set_config('request.jwt.claim.sub',other_id::text,true);
 begin perform public.lesson_conversation(d.id,1,'{}');raise exception 'Other org access';exception when raise_exception then if sqlerrm<>'Not assigned' then raise;end if;end;
 select profile_id into strict who from public.family_children where id=d.child;
 select count(*) into reply_count from public.lesson_replies where detail=d.id;
 select count(*) into ack_count from public.lesson_confirmations where detail=d.id;
 if ack_count<1 then raise exception 'Missing receipt';end if;
 perform set_config('request.jwt.claim.sub',who::text,true);
 msg:=jsonb_build_object('key',gen_random_uuid(),'text','Retry after disconnect');
 perform public.lesson_conversation(d.id,1,msg);
 perform public.lesson_conversation(d.id,1,msg);
 if (select count(*) from public.lesson_replies where detail=d.id)<>reply_count+1 then raise exception 'Duplicate reply';end if;
 perform set_config('request.jwt.claim.sub',d.writer::text,true);
 select j into strict row_data from jsonb_array_elements(public.work_register(d.slot,1,'all',(select code from campus_students where id=d.student))->'rows') j where j->>'id'=d.student::text;
 perform public.review_mark(d.slot,row_data||'{"action":"request","reason":"Audit after feedback","mark":"unmarked"}'::jsonb);
 select id into strict req from public.mark_reviews where entity=d.student and slot=d.slot and state='pending';
 payload:=row_data||jsonb_build_object('action','accepted','request',req);
 begin perform public.review_mark(d.slot,payload);raise exception 'Teacher bypass';exception when raise_exception then if sqlerrm<>'Owner required' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 begin
 perform public.review_mark(d.slot,payload);
 raise exception 'Forced rollback' using errcode='P0099';
 exception when sqlstate 'P0099' then null;end;
 if (select credits from public.campus_students where id=d.student)<>prev or (select state from public.mark_reviews where id=req)<>'pending' then raise exception 'Partial rollback';end if;
 perform public.review_mark(d.slot,payload);
 begin perform public.review_mark(d.slot,payload);raise exception 'Double approved';exception when raise_exception then if sqlerrm<>'Not eligible' then raise;end if;end;
 if (select credits from public.campus_students where id=d.student)<>prev+1 or (select count(*) from public.lesson_confirmations where detail=d.id)<>ack_count then raise exception 'Refund or receipt';end if;
 perform set_config('request.jwt.claim.sub',who::text,true);
 if public.lesson_conversation(d.id,1,'{}')->>'mark'<>'unmarked' then raise exception 'Wrong current mark';end if;
end $check$;
rollback;
