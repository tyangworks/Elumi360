-- Only on disposable journey fixtures, under rollback.
begin;
do $$
declare r public.campus_students; actor uuid; start_at timestamptz; page jsonb; n int;
begin
 select s.* into strict r from public.campus_students s join public.credit_reviews x on x.student=s.id where x.decision='accepted' order by x.created_at desc limit 1;
 select profile_id into strict actor from public.provider_memberships where provider_id=r.org and role='owner' limit 1;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 if has_function_privilege('anon','public.exchange_action(text,uuid,jsonb)','execute') or has_table_privilege('authenticated','public.makeup_requests','update')
 or has_function_privilege('authenticated','public.exchange_choices(uuid,uuid,uuid)','execute') then raise exception 'Bad privileges';end if;
 with inserted as (insert into public.campus_people(id,org,code) select gen_random_uuid(),r.org,'LOAD_'||i from generate_series(1,10000) i returning id,code)
 insert into public.campus_students(org,code,campus,class_id,person,label,credits) select r.org,code,r.campus,r.class_id,id,'Synthetic '||code,0 from inserted;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select actor,'system','Load','Load','Page '||i,'Page '||i,'/account/notifications' from generate_series(1,10000) i;
 analyze public.campus_students;analyze public.notifications;
 start_at:=clock_timestamp();
 page:=public.campus_page(r.campus,r.class_id,'','LOAD_',200,50,'',false);
 if (page->>'total')::int<>10000 or jsonb_array_length(page->'rows')<>50 then raise exception 'Paging';end if;
 raise notice '10k roster search page 200: %',clock_timestamp()-start_at;
 start_at:=clock_timestamp();
 select count(*) into n from (select * from public.notifications where profile_id=actor and read_at is null order by created_at desc,id desc limit 21) p;
 if n<>21 then raise exception 'Notification paging';end if;
 raise notice '10k notification seek first 21: %',clock_timestamp()-start_at;
 start_at:=clock_timestamp();
 page:=public.org_inbox(r.org,'pending',1);
 raise notice '10k pending reviews: %',clock_timestamp()-start_at;
end $$;
do $$
declare q public.makeup_requests;before_units int;invalid public.occurrences;
begin
 select x.* into strict q from public.makeup_requests x join public.campus_entries e on e.student=x.student and e.slot=x.target where x.state='booked' and e.mark in ('present','late') limit 1;
 select credits into before_units from public.campus_students where id=q.student;
 perform set_config('request.jwt.claim.sub',q.reviewer::text,true);
 begin
 perform public.exchange_action('present',q.id,'{}');
 raise exception 'Repeated mark accepted';
 exception when no_data_found then null;end;
 if before_units<>(select credits from public.campus_students where id=q.student) then raise exception 'Double charge';end if;
 select * into strict q from public.makeup_requests where target in (with recursive trail(slot) as (select q.target union all select h.original from public.campus_closures h join trail t on t.slot=h.replacement) select slot from trail) and state in ('approved','withdrawn') and reviewer is not null and id<>q.id limit 1;
 perform set_config('request.jwt.claim.sub',q.applicant::text,true);
 begin
 perform public.exchange_action('book',q.id,'{}');
 raise exception 'Stale booking succeeded';
 exception when sqlstate 'P0031' then null;end;
 if not exists(select from public.campus_entries where student=q.student and slot=q.source) then raise exception 'Lost seat';end if;
 select other.* into strict invalid from public.occurrences target join public.occurrences other on other.session_id=target.session_id
 where target.id=q.target and other.ends_at-other.starts_at=interval '90 minutes' limit 1;
 update public.makeup_requests set state='pending' where id=q.id;
 begin
 perform public.review_batch('decline',jsonb_build_array(jsonb_build_object('id',q.id,'student',q.student)));
 raise exception 'Guardian self-approved review';
 exception when raise_exception then if sqlerrm<>'Owner required' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',q.reviewer::text,true);
 begin
 perform public.review_batch('decline',jsonb_build_array(jsonb_build_object('id',q.id,'student',q.student),jsonb_build_object('id',q.id,'student',q.student)));
 raise exception 'Batch replay';
 exception when raise_exception then if sqlerrm<>'Invalid action' then raise;end if;end;
 if (select state from public.makeup_requests where id=q.id)<>'pending' then raise exception 'Partial commit';end if;
 perform set_config('request.jwt.claim.sub',q.applicant::text,true);
 perform public.exchange_action('withdraw',q.id,'{}');
 begin
 perform public.exchange_action('apply',q.student,jsonb_build_object('slot',q.source,'target',invalid.id,'time',invalid.starts_at,'version',q.version));
 raise exception 'Unequal duration allowed';
 exception when sqlstate 'P0031' then null;end;
 update public.makeup_requests set state='approved' where id=q.id;
 delete from public.campus_entries where student=q.student and slot=q.source;
 if (select state from public.makeup_requests where id=q.id)<>'withdrawn' then raise exception 'Obsolete request';end if;
end $$;
rollback;
