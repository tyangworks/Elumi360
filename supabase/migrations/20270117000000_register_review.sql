create table public.mark_reviews(
 id uuid primary key default gen_random_uuid(),slot uuid not null references public.occurrences,src text not null check(src in ('import','web')),
 entity uuid not null,previous text not null,desired text not null,version text not null,reason text not null check(length(reason) between 1 and 300),
 requested uuid not null references public.profiles,requested_at timestamptz default now() not null,
 state text not null default 'pending' check(state in ('pending','accepted','declined','stale')),reviewer uuid references public.profiles,reviewed_at timestamptz,delta int);
create unique index one_mark_review on public.mark_reviews(slot,src,entity) where state='pending';
create index reviews_by_slot on public.mark_reviews(slot,entity,requested_at desc);
create table public.lesson_replies(
 id uuid primary key default gen_random_uuid(),detail uuid not null references public.lesson_details,
 actor uuid not null references public.profiles,guardian boolean not null,body text not null check(length(body) between 1 and 1000),
 created_at timestamptz not null default now());
create index replies_by_lesson on public.lesson_replies(detail,created_at desc,id);
alter table public.mark_reviews enable row level security;
alter table public.lesson_replies enable row level security;
revoke all on public.mark_reviews,public.lesson_replies from public,anon,authenticated;

-- A correction preserves the feedback and acknowledgement history.
create function public.reconcile_mark() returns trigger language plpgsql security definer set search_path='' as $$
declare lesson uuid; entry_id uuid; source_name text;
begin
 if tg_table_name='campus_entries' then lesson:=new.slot;entry_id:=new.student;source_name:='import';
 else select occurrence_id into lesson from public.enrollments where id=new.enrollment_id;entry_id:=new.enrollment_id;source_name:='web';end if;
 update public.mark_reviews set state='stale',reviewed_at=now() where slot=lesson and entity=entry_id and src=source_name and state='pending';
 if new.mark in ('absent','unmarked') then
 update public.lesson_details set early=false where slot=lesson and (case when source_name='web' then enrollment=entry_id else student=entry_id end);
 end if;
 return new;
end $$;
create trigger reconcile_roster after update of mark on public.campus_entries for each row when(old.mark<>new.mark) execute function public.reconcile_mark();
create trigger reconcile_online after update of mark on public.lesson_attendance for each row when(old.mark<>new.mark) execute function public.reconcile_mark();

create function public.review_mark(p_slot uuid,p_item jsonb) returns void language plpgsql security definer set search_path='' as $$
declare o public.occurrences; org_id uuid; uid uuid:=auth.uid(); subject uuid:=(p_item->>'id')::uuid;
 source_name text:=p_item->>'src'; desired_mark text:=p_item->>'mark'; explanation text:=btrim(p_item->>'reason');
 current_mark text; ver text; kid uuid; req public.mark_reviews; decision text:=p_item->>'action'; marker text; units int;
begin
 select * into strict o from public.occurrences where id=p_slot and status in ('scheduled','completed') and starts_at<=now() for update;
 select provider_id into strict org_id from public.locations where id=o.location_id and status='active';
 if not (public.is_campus_owner(org_id,uid) or public.visiting_access(o.id)) then raise exception 'Access denied';end if;
 if source_name='import' then
 select e.mark,e.revision::text,a.child into strict current_mark,ver,kid from public.campus_students s join public.campus_people a on a.id=s.person
 join public.campus_entries e on e.student=s.id where s.id=subject and s.org=org_id and e.slot=p_slot for update of s,e;
 elsif source_name='web' then
 select m.mark,m.recorded_at::text,w.child_id into strict current_mark,ver,kid from public.enrollments w join public.lesson_attendance m on m.enrollment_id=w.id
 where w.id=subject and w.provider_id=org_id and w.occurrence_id=p_slot and w.quantity=1 and w.status='confirmed'
 and not exists(select from public.student_learning where enrollment_id=w.id and state in ('approved','made_up','transferred')) for update of w,m;
 else raise exception 'Invalid source';end if;
 if public.child_access(kid) or current_mark='unmarked' then raise exception 'Not eligible';end if;
 if decision='request' then
 if desired_mark is null or desired_mark not in ('unmarked','present','late','absent') or desired_mark=current_mark or (p_item->>'version') is distinct from ver then raise exception 'Refresh';end if;
 insert into public.mark_reviews(slot,src,entity,previous,desired,version,reason,requested)
 values(p_slot,source_name,subject,current_mark,desired_mark,ver,explanation,uid);
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select profile_id,'system','Attendance review','考勤复核','Review the correction in Class register.','请在统一点名工作台复核考勤更正。','/provider/teaching#register'
 from public.provider_memberships where provider_id=org_id and status='active' and role='owner';
 return;
 end if;
 if decision is null or decision not in ('accepted','declined') or not public.is_campus_owner(org_id,uid) then raise exception 'Owner required';end if;
 select * into strict req from public.mark_reviews where id=(p_item->>'request')::uuid and slot=p_slot and src=source_name and entity=subject and state='pending' and version=ver and previous=current_mark for update;
 update public.mark_reviews set state=decision,reviewer=uid,reviewed_at=now() where id=req.id;
 if decision='accepted' then
 if source_name='import' then
 units:=public.correct_imported(subject,p_slot,ver::uuid,req.desired,req.reason);
 update public.mark_reviews set delta=units where id=req.id;
 else
 marker:=extract(epoch from o.updated_at)::text||':'||coalesce((select revision::text from public.lesson_teaching where occurrence_id=p_slot),'');
 perform public.manage_lesson(p_slot,req.desired,marker,subject,current_mark);
 end if;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select f,'system','Attendance corrected','考勤已更正','Check updated attendance and lesson balance.','请查看更新后的考勤与课时余额。','/account/family#progress' from public.family_members(kid) f;
 end if;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 values(req.requested,'system','Attendance reviewed','考勤已复核',decision,case when decision='accepted' then '更正已通过' else '更正未通过' end,'/provider/teaching#register');
end $$;

create function public.lesson_conversation(p_id uuid,p_page int,p_post jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare d public.lesson_details; parent boolean; msg text; n int; flag text;
begin
 select * into strict d from public.lesson_details where id=p_id and note is not null for share;
 perform 1 from public.child_delegates where child=d.child and member=auth.uid() for share;
 parent:=public.child_access(d.child);
 if not parent then
 perform 1 from public.lesson_teaching t join public.provider_invitations i on i.id=t.invitation_id
 where t.occurrence_id=d.slot and t.teacher_id=auth.uid() and i.status='accepted' and not t.leave_pending for share of t,i;
 if not found or not public.visiting_access(d.slot) then raise exception 'Not assigned';end if;
 end if;
 if d.student is not null then
 select e.mark into strict flag from public.campus_entries e join public.campus_students s on s.id=e.student join public.campus_people a on a.id=s.person where e.slot=d.slot and e.student=d.student and a.child=d.child;
 else
 select m.mark into strict flag from public.enrollments w join public.student_learning r on r.enrollment_id=w.id join public.lesson_attendance m on m.enrollment_id=w.id
 where w.id=d.enrollment and w.child_id=d.child and w.occurrence_id=d.slot and r.feedback=d.note;
 end if;
 if p_post ? 'text' then
 msg:=btrim(p_post->>'text');
 if msg is null or length(msg) not between 1 and 1000 then raise exception 'Invalid reply';end if;
 insert into public.lesson_replies(id,detail,actor,guardian,body) values((p_post->>'key')::uuid,d.id,auth.uid(),parent,msg) on conflict do nothing;
 if found then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select f,'system','New lesson reply','课后反馈有新回复','Open the lesson conversation.','请查看课后沟通。',case when parent then '/provider/teaching#register' else '/account/family#progress' end
 from (select teacher_id f from public.lesson_teaching where occurrence_id=d.slot and parent union select public.family_members(d.child) where not parent) recipients where f<>auth.uid();
 end if;end if;
 return jsonb_build_object('mark',flag,'messages',array(select jsonb_build_object('id',id,'body',body,'at',created_at,'parent',guardian)
 from public.lesson_replies where detail=d.id order by created_at desc,id limit 21 offset (least(100000,greatest(1,p_page))-1)*20));
end $$;
create function public.work_register(p_slot uuid,p_page int,p_view text,p_query text) returns jsonb language sql stable security definer set search_path='' as $$
 with eligible as materialized (
 select o.id,o.starts_at,(o.starts_at at time zone o.timezone)::date=(now() at time zone o.timezone)::date today,l.name site,cl.title_en title,cl.title_zh zh,l.provider_id org,
 concat(o.updated_at::text,'/',t.revision::text) token,t.teacher_id=auth.uid() and not t.leave_pending assigned
 from public.occurrences o join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 left join public.lesson_teaching t on t.occurrence_id=o.id
 where (p_slot is null or p_slot='00000000-0000-0000-0000-000000000000' or o.id=p_slot) and o.status in ('scheduled','completed')
 and (o.id=p_slot or p_view='all' or (p_view='today' and (o.starts_at at time zone o.timezone)::date=(now() at time zone o.timezone)::date)
 or (p_view='review' and exists(select from public.mark_reviews where slot=o.id and state='pending'))
 or (p_view='pending' and o.starts_at<=now() and (exists(select from public.campus_entries where slot=o.id and mark='unmarked') or exists(select from public.enrollments w where w.occurrence_id=o.id and w.status='confirmed' and not exists(select from public.lesson_attendance where enrollment_id=w.id and mark<>'unmarked'))))
 or (p_view='feedback' and (exists(select from public.campus_entries ce join public.campus_students cs on cs.id=ce.student join public.campus_people cp on cp.id=cs.person where ce.slot=o.id and ce.mark in ('present','late') and cp.child is not null and not exists(select from public.lesson_details where slot=o.id and student=cs.id and note is not null))
 or exists(select from public.enrollments w join public.lesson_attendance a on a.enrollment_id=w.id where w.occurrence_id=o.id and w.status='confirmed' and a.mark in ('present','late') and not exists(select from public.student_learning where enrollment_id=w.id and feedback is not null)))))
 and (public.visiting_access(o.id) or public.is_campus_owner(l.provider_id,auth.uid()))
 and (exists(select from public.campus_entries where slot=o.id) or exists(select from public.enrollments where occurrence_id=o.id and status='confirmed'))
 order by (o.starts_at<=now()) desc,abs(extract(epoch from o.starts_at-now())),o.id
 limit 21 offset case when p_slot is null or p_slot='00000000-0000-0000-0000-000000000000' then (least(100000,greatest(1,p_page))-1)*20 else 0 end
 ), roster as (
 select s.id,'import' src,s.label,e.mark,e.revision::text rev,e.charge_absent charge,a.child kid,d.early,d.note,d.id detail,e.revision::text version,s.code code
 from eligible o join public.campus_entries e on e.slot=o.id join public.campus_students s on s.id=e.student and s.org=o.org join public.campus_people a on a.id=s.person
 left join public.lesson_details d on d.slot=o.id and d.student=s.id
 where o.id=p_slot and not coalesce(public.child_access(a.child),false)
 union all
 select e.id,'web',c.display_name,coalesce(m.mark,'unmarked'),concat(o.id,'/',r.revision::text,'/',m.mark),
 coalesce((e.booking_rules->>'charge_absent')::boolean,false),c.id,d.early,r.feedback,d.id,m.recorded_at::text,left(e.id::text,8)
 from eligible o join public.enrollments e on e.occurrence_id=o.id and e.provider_id=o.org
 join public.family_children c on c.id=e.child_id and c.profile_id=e.family_profile_id
 left join public.lesson_attendance m on m.enrollment_id=e.id left join public.student_learning r on r.enrollment_id=e.id
 left join public.lesson_details d on d.slot=o.id and d.enrollment=e.id
 where o.id=p_slot and e.status='confirmed' and e.quantity=1 and coalesce(r.state,'none') not in ('approved','transferred','made_up') and not public.child_access(c.id))
 select jsonb_build_object('slots',array(select jsonb_build_object('id',o.id,'at',o.starts_at,'site',site,'title',title,'zh',zh,'token',token,'owner',public.is_campus_owner(o.org,auth.uid()),'today',today,'reviews',(select count(*) from public.mark_reviews where slot=o.id and state='pending'),'started',o.starts_at<=now(),'assigned',coalesce(assigned,false)) from eligible o),
 'rows',array(select jsonb_build_object('id',id,'src',src,'name',label,'mark',mark,'rev',rev,'charge',charge,'early',coalesce(early,false),'note',note,'linked',kid is not null,
 'code',code,'version',version,'detail',detail,
 'review',(select jsonb_build_object('id',x.id,'reason',x.reason,'old',x.previous,'next',x.desired,'state',x.state,'delta',x.delta) from public.mark_reviews x where x.entity=roster.id and x.src=roster.src and x.slot=p_slot order by (state='pending') desc,requested_at desc limit 1),
 'acks',(select count(*) from public.lesson_confirmations where detail=roster.detail)) from roster where (case when p_query='' then true when exists(select from roster exact_match where lower(exact_match.code)=lower(p_query)) then lower(code)=lower(p_query) else strpos(lower(label),lower(p_query))>0 or strpos(lower(code),lower(p_query))>0 end) and
 (p_view='all' or (p_view='pending' and mark='unmarked') or (p_view='feedback' and kid is not null and note is null and mark in ('present','late')) or (p_view='review' and exists(select from public.mark_reviews z where z.slot=p_slot and z.entity=roster.id and z.state='pending'))) order by label,id limit 21 offset (least(100000,greatest(1,p_page))-1)*20))
$$;


create function public.family_growth() returns jsonb language sql stable security definer set search_path='' as $$
 with kids as materialized (select id,display_name from public.family_children where public.child_access(id)),
 lines as (
 select k.id,k.display_name,o.session_id,e.mark,e.slot,d.note,d.early,o.starts_at
 from kids k join public.campus_people a on a.child=k.id join public.campus_students s on s.person=a.id
 join public.campus_entries e on e.student=s.id join public.occurrences o on o.id=e.slot
 left join public.lesson_details d on d.slot=e.slot and d.student=s.id and d.child=k.id
 where o.status<>'cancelled' and o.starts_at<=now()
 union all
 select k.id,k.display_name,o.session_id,coalesce(m.mark,'unmarked'),o.id,r.feedback,d.early,o.starts_at
 from kids k join public.enrollments w on w.child_id=k.id and w.status='confirmed' and w.quantity=1
 join public.occurrences o on o.id=w.occurrence_id left join public.lesson_attendance m on m.enrollment_id=w.id
 left join public.student_learning r on r.enrollment_id=w.id left join public.lesson_details d on d.enrollment=w.id and d.slot=o.id
 where o.status<>'cancelled' and o.starts_at<=now() and coalesce(r.state,'none') not in ('approved','transferred','made_up'))
 select to_jsonb(array(select jsonb_build_object('id',l.id,'name',l.display_name,'program',g.id,'provider',p.name,'title',g.title_en,'zh',g.title_zh,
 'attended',count(*) filter(where l.mark in ('late','present')),'absent',count(*) filter(where l.mark='absent'),'late',count(*) filter(where l.mark='late'),
 'early',count(*) filter(where l.early and l.mark in ('present','late')),'feedback',count(l.note),'last',max(l.starts_at) filter(where l.mark in ('late','present')),
 'latest',(array_agg(l.note order by l.starts_at desc) filter(where l.note is not null and l.mark in ('present','late')))[1])
 from lines l join public.sessions cl on cl.id=l.session_id join public.programs g on g.id=cl.program_id join public.providers p on p.id=g.provider_id
 group by l.id,l.display_name,g.id,p.name order by l.display_name,max(l.starts_at) desc))
$$;
revoke all on function public.family_growth(),public.reconcile_mark(),public.review_mark(uuid,jsonb),public.lesson_conversation(uuid,int,jsonb),public.work_register(uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.family_growth(),public.review_mark(uuid,jsonb),public.lesson_conversation(uuid,int,jsonb),public.work_register(uuid,int,text,text) to authenticated;


-- Open a historical roster in its actual reporting month.
create or replace function public.campus_page(p_location uuid,p_class uuid,p_slot text,p_query text,p_page int,p_size int,p_month text,p_online boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare provider uuid:=public.allowed_campus(p_location); lesson uuid:=nullif(p_slot,'')::uuid;
 month_start date:=coalesce((nullif(p_month,'')||'-01')::date,date_trunc('month',now() at time zone 'America/Toronto')::date);
 lo timestamptz:=month_start::timestamp at time zone 'America/Toronto'; hi timestamptz:=(month_start+interval '1 month') at time zone 'America/Toronto';
begin
 if provider is null or not exists(select from public.session_locations sl join public.sessions s on s.id=sl.session_id join public.programs g on g.id=s.program_id where sl.location_id=p_location and sl.session_id=p_class and g.provider_id=provider)
 then raise exception 'Denied' using errcode='42501';end if;
 if lesson is not null and nullif(p_month,'') is null then
 select date_trunc('month',o.starts_at at time zone 'America/Toronto')::date into strict month_start
 from public.occurrences o where o.id=lesson and o.session_id=p_class and o.location_id=p_location;
 lo:=month_start::timestamp at time zone 'America/Toronto';
 hi:=(month_start+interval '1 month') at time zone 'America/Toronto';
 end if;
 if p_page is null or p_size is null or p_page not between 1 and 1000000 or p_size not between 1 and 500 or length(p_query)>100 then raise exception 'Bad page';end if;
 return (
 with roster as not materialized (
 select u.id,u.code,u.label,u.credits,u.revision from public.campus_students u
 where not p_online and u.campus=p_location and u.class_id=p_class and (lesson is null or exists(select from public.campus_entries where student=u.id and slot=lesson))
 union all
 select distinct c.id,left(c.id::text,8),c.display_name,null::int,null::uuid
 from public.enrollments e join public.occurrences o on o.id=e.occurrence_id join public.family_children c on c.id=e.child_id and c.profile_id=e.family_profile_id
 where p_online and e.provider_id=provider and e.status='confirmed' and e.quantity=1 and o.location_id=p_location and o.session_id=p_class and o.status<>'cancelled'
 ), matches as not materialized (
 select * from roster where p_query='' or strpos(lower(label),lower(p_query))>0 or strpos(lower(code),lower(p_query))>0
 ), page_rows as (
 select * from matches order by code,id limit p_size offset (p_page-1)*p_size
 ), meetings as materialized (
 select o.id,o.starts_at from public.occurrences o where o.location_id=p_location and o.session_id=p_class and o.status<>'cancelled' and o.starts_at>=lo and o.starts_at<hi
 ), scans as (
 select count(*) filter(where e.mark in ('present','late')) attendance,
 count(*) filter(where e.mark in ('present','late') or (e.mark='absent' and e.charge_absent)) used
 from public.campus_entries e join meetings o on o.id=e.slot
 )
 select jsonb_build_object('month',to_char(month_start,'YYYY-MM'),'total',(select count(*) from matches),
 'rows',array(select jsonb_build_object('id',p.id,'code',p.code,'name',p.label,'balance',p.credits,'revision',p.revision,'mark',a.mark,'version',a.revision,
 'held',(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot where e.student=p.id and e.mark='unmarked' and o.status<>'cancelled'))
 from page_rows p left join public.campus_entries a on a.student=p.id and a.slot=lesson order by p.code,p.id),
 'slots',array(select jsonb_build_object('id',m.id,'time',to_char(m.starts_at at time zone 'America/Toronto','YYYY-MM-DD HH24:MI'),'started',m.starts_at<=now())
 from meetings m where exists(select from public.campus_entries a where a.slot=m.id) order by m.starts_at desc),
 'attendance',(select attendance from scans),'used',(select used from scans),
 'renewed',(select coalesce(sum(delta),0) from public.campus_log where campus=p_location and class_id=p_class and action='renew' and created_at>=lo and created_at<hi),
 'enrolled',(select count(*) from public.campus_students where campus=p_location and class_id=p_class),
 'onlineVisits',(select coalesce(sum(e.quantity),0) from public.enrollments e join meetings m on m.id=e.occurrence_id join public.lesson_attendance a on a.enrollment_id=e.id where e.status='confirmed' and a.mark in ('present','late'))
 ));
end $$;
