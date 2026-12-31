-- Attendance details never grant access by themselves.
create table public.lesson_details(
 id uuid primary key default gen_random_uuid(), slot uuid not null references public.occurrences,
 student uuid references public.campus_students, enrollment uuid references public.enrollments,
 early boolean not null default false, note text check(length(note) between 1 and 1500),
 child uuid references public.family_children, writer uuid references public.profiles, written_at timestamptz,
 check(num_nonnulls(student,enrollment)=1), unique(slot,student),unique(slot,enrollment));
create table public.lesson_confirmations(
 detail uuid references public.lesson_details on delete cascade, guardian uuid references public.profiles on delete cascade,
 confirmed_at timestamptz not null default now(),primary key(detail,guardian));
alter table public.lesson_details enable row level security;
alter table public.lesson_confirmations enable row level security;
revoke all on public.lesson_details,public.lesson_confirmations from public,anon,authenticated;
create index detail_child on public.lesson_details(child,written_at desc);
create index application_child on public.makeup_requests(child,created_at desc);

create function public.register_data(p_slot uuid,p_page int) returns jsonb language sql stable security definer set search_path='' as $$
 with eligible as materialized (
 select o.id,o.starts_at,l.name site,cl.title_en title,cl.title_zh zh,l.provider_id org,
 concat(o.updated_at::text,'/',t.revision::text) token,t.teacher_id=auth.uid() and not t.leave_pending assigned
 from public.occurrences o join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 left join public.lesson_teaching t on t.occurrence_id=o.id
 where (p_slot is null or p_slot='00000000-0000-0000-0000-000000000000' or o.id=p_slot) and o.status in ('scheduled','completed')
 and (public.visiting_access(o.id) or public.is_campus_owner(l.provider_id,auth.uid()))
 and (exists(select from public.campus_entries where slot=o.id) or exists(select from public.enrollments where occurrence_id=o.id and status='confirmed'))
 order by (o.starts_at<=now()) desc,abs(extract(epoch from o.starts_at-now())),o.id
 limit 21 offset case when p_slot is null or p_slot='00000000-0000-0000-0000-000000000000' then (least(100000,greatest(1,p_page))-1)*20 else 0 end
 ), roster as (
 select s.id,'import' src,s.label,e.mark,e.revision::text rev,e.charge_absent charge,a.child kid,d.early,d.note,d.id detail
 from eligible o join public.campus_entries e on e.slot=o.id join public.campus_students s on s.id=e.student and s.org=o.org join public.campus_people a on a.id=s.person
 left join public.lesson_details d on d.slot=o.id and d.student=s.id
 where o.id=p_slot and not coalesce(public.child_access(a.child),false)
 union all
 select e.id,'web',c.display_name,coalesce(m.mark,'unmarked'),concat(o.id,'/',r.revision::text,'/',m.mark),
 coalesce((e.booking_rules->>'charge_absent')::boolean,false),c.id,d.early,r.feedback,d.id
 from eligible o join public.enrollments e on e.occurrence_id=o.id and e.provider_id=o.org
 join public.family_children c on c.id=e.child_id and c.profile_id=e.family_profile_id
 left join public.lesson_attendance m on m.enrollment_id=e.id left join public.student_learning r on r.enrollment_id=e.id
 left join public.lesson_details d on d.slot=o.id and d.enrollment=e.id
 where o.id=p_slot and e.status='confirmed' and e.quantity=1 and coalesce(r.state,'none') not in ('approved','transferred','made_up') and not public.child_access(c.id))
 select jsonb_build_object('slots',array(select jsonb_build_object('id',o.id,'at',o.starts_at,'site',site,'title',title,'zh',zh,'token',token,'started',o.starts_at<=now(),'assigned',coalesce(assigned,false)) from eligible o),
 'rows',array(select jsonb_build_object('id',id,'src',src,'name',label,'mark',mark,'rev',rev,'charge',charge,'early',coalesce(early,false),'note',note,'linked',kid is not null,
 'acks',(select count(*) from public.lesson_confirmations where detail=roster.detail)) from roster order by label,id limit 21 offset (least(100000,greatest(1,p_page))-1)*20))
$$;

create function public.register_write(p_slot uuid,p_token text,p_rows jsonb) returns int language plpgsql security definer set search_path='' as $$
<<register_write>> declare o public.occurrences; t public.lesson_teaching; org uuid; who uuid:=auth.uid(); item jsonb; key_id uuid; sid uuid; web uuid; kid uuid;
 s public.campus_students; e public.campus_entries; m text; mode text; fee int; cnt int:=0; msg text; current_mark text; rec public.student_learning; existing uuid;
begin
 if jsonb_array_length(p_rows) not between 1 and 20 or p_rows is null or who is null then raise exception 'Invalid batch';end if;
 select * into strict o from public.occurrences where id=p_slot and starts_at<=now() and status in ('scheduled','completed') for update;
 select provider_id into strict org from public.locations where id=o.location_id and status='active';
 select * into t from public.lesson_teaching where occurrence_id=o.id for share;
 perform 1 from public.provider_invitations where teacher_location_id=o.location_id and accepted_by_profile_id=who and status='accepted' for share;
 perform 1 from public.campus_leads a join public.provider_invitations i on i.id=a.invitation_id where i.teacher_location_id=o.location_id and i.accepted_by_profile_id=who for share of a;
 if p_token is distinct from concat(o.updated_at::text,'/',t.revision::text) or not (public.visiting_access(o.id) or public.is_campus_owner(org,who)) then raise exception 'Access or schedule changed';end if;
 for item in select value from jsonb_array_elements(p_rows) order by value->>'id' loop
 key_id:=(item->>'id')::uuid;mode:=item->>'mark';sid:=null;web:=null;msg:=nullif(btrim(item->>'note'),'');
 if mode is null or mode not in ('present','late','early','absent','feedback') then raise exception 'Bad mark';end if;
 m:=mode;
 if item->>'src'='import' then
 sid:=key_id;
 select * into strict s from public.campus_students where id=sid and campus_students.org=register_write.org for update;
 select child into strict kid from public.campus_people where id=s.person for share;
 select * into strict e from public.campus_entries where student=sid and slot=o.id and revision::text=item->>'rev' for update;
 current_mark:=e.mark;
 elsif item->>'src'='web' then
 web:=key_id;
 select c.id into strict kid from public.enrollments w join public.family_children c on c.id=w.child_id and c.profile_id=w.family_profile_id
 where w.id=web and w.provider_id=org and w.occurrence_id=o.id and w.quantity=1 and w.status='confirmed' for update of w;
 select mark into current_mark from public.lesson_attendance where enrollment_id=web for update;
 select * into rec from public.student_learning where enrollment_id=web for update;
 if rec.state in ('approved','transferred','made_up') or item->>'rev' is distinct from concat(o.id,'/',rec.revision::text,'/',current_mark) then raise exception 'Reload';end if;
 else raise exception 'Bad source';end if;
 if public.child_access(kid) then raise exception 'Family conflict';end if;
 if mode='early' then
 if current_mark is null or current_mark not in ('present','late') then raise exception 'Attendance required';end if;
 select id into existing from public.lesson_details d where d.slot=o.id and (d.student=sid or d.enrollment=web) for update;
 if existing is null then
 insert into public.lesson_details(slot,student,enrollment,early,child) values(o.id,sid,web,true,kid);
 else
 update public.lesson_details set early=true where id=existing and not early;
 if not found then raise exception 'Already marked';end if;
 end if;
 elsif mode='feedback' then
 if kid is null or current_mark is null or current_mark not in ('present','late') or msg is null or length(msg)>1500 or t.teacher_id is distinct from who or t.leave_pending or not public.visiting_access(o.id)
 then raise exception 'Teacher and attendance required';end if;
 if web is not null then
 if rec.feedback is not null then raise exception 'Already sent';end if;
 perform public.student_action(web,'feedback',concat(o.updated_at::text,'/',rec.revision::text,'/',current_mark),msg);
 end if;
 select id into existing from public.lesson_details d where d.slot=o.id and (d.student=sid or d.enrollment=web) for update;
 if existing is null then
 insert into public.lesson_details(slot,student,enrollment,child,note,writer,written_at) values(o.id,sid,web,kid,msg,who,now());
 else
 update public.lesson_details set note=msg,child=kid,writer=who,written_at=now() where id=existing and note is null;
 if not found then raise exception 'Already sent';end if;end if;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select f,'system','Lesson feedback','课后反馈','Review and acknowledge the teacher’s feedback.','请查看并确认老师的课后反馈。','/account/family#progress' from public.family_members(kid) f
 where web is null or not exists(select from public.family_children where id=kid and profile_id=f);
 else
 if coalesce(current_mark,'unmarked')<>'unmarked' then raise exception 'Already marked';end if;
 if sid is not null then
 fee:=(m in ('present','late') or e.charge_absent)::int;
 update public.campus_entries set mark=m,actor=who,revision=gen_random_uuid() where student=sid and slot=o.id;
 if s.credits-fee<(select count(*) from public.campus_entries z join public.occurrences a on a.id=z.slot where z.student=sid and z.mark='unmarked' and a.status<>'cancelled') then raise exception 'Insufficient';end if;
 update public.campus_students set credits=credits-fee,revision=gen_random_uuid() where id=sid;
 insert into public.campus_log(student,campus,class_id,actor,action,delta,slot) values(sid,o.location_id,o.session_id,who,m,-fee,o.id);
 else
 insert into public.lesson_attendance(enrollment_id,mark,recorded_by) values(web,m,who)
 on conflict(enrollment_id) do update set mark=excluded.mark,recorded_by=excluded.recorded_by,recorded_at=now() where lesson_attendance.mark='unmarked';
 if not found then raise exception 'Already marked';end if;
 insert into public.lesson_events(occurrence_id,actor_id,kind,enrollment_id) values(o.id,who,m,web);
 end if;
 end if;
 cnt:=cnt+1;
 end loop;return cnt;
end $$;

create function public.family_progress(p_page int) returns jsonb language sql stable security definer set search_path='' as $$
 with feed as (
 select q.id,q.child,q.target slot,coalesce(q.booked_at,q.reviewed_at,q.created_at) stamp,q.state kind,null::text note,false early
 from public.makeup_requests q join public.campus_students s on s.id=q.student join public.campus_people a on a.id=s.person and a.child=q.child
 where public.child_access(q.child)
 union all
 select d.id,d.child,d.slot,d.written_at,'feedback',d.note,d.early from public.lesson_details d
 where d.note is not null and public.child_access(d.child) and (
 exists(select from public.campus_students s join public.campus_people a on a.id=s.person where s.id=d.student and a.child=d.child)
 or exists(select from public.enrollments w join public.student_learning r on r.enrollment_id=w.id where w.id=d.enrollment and w.child_id=d.child and r.feedback=d.note)))
 select to_jsonb(array(select jsonb_build_object('id',f.id,'child',c.display_name,'at',o.starts_at,'site',l.name,'title',cl.title_en,'zh',cl.title_zh,'kind',f.kind,
 'note',f.note,'early',f.early,'ack',x.confirmed_at,'cover',coalesce(t.override_lead,false))
 from feed f join public.family_children c on c.id=f.child join public.occurrences o on o.id=f.slot join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 left join public.lesson_teaching t on t.occurrence_id=o.id left join public.lesson_confirmations x on x.detail=f.id and x.guardian=auth.uid()
 order by f.stamp desc,f.id limit 21 offset (least(100000,greatest(1,p_page))-1)*20))
$$;
create function public.confirm_lesson(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare d public.lesson_details;
begin
 select * into strict d from public.lesson_details where id=p_id and note is not null for share;
 perform 1 from public.child_delegates where child=d.child and member=auth.uid() for share;
 if not public.child_access(d.child) or not (
 exists(select from public.campus_students s join public.campus_people a on a.id=s.person where s.id=d.student and a.child=d.child)
 or exists(select from public.enrollments w join public.student_learning r on r.enrollment_id=w.id where w.id=d.enrollment and w.child_id=d.child and r.feedback=d.note))
 then raise exception 'Family required';end if;
 insert into public.lesson_confirmations(detail,guardian) values(d.id,auth.uid()) on conflict do nothing;
end $$;
-- Keep imported families informed as well as online enrollments.
create function public.imported_changes() returns trigger language plpgsql security definer set search_path='' as $$
declare lesson uuid;cover boolean:=tg_table_name='lesson_teaching';
begin
 if cover then lesson:=new.occurrence_id;else
 lesson:=new.id;
 update public.makeup_requests set at_target=new.starts_at where target=lesson and state='booked';
 end if;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select distinct f,'system',case when cover then 'Teaching change' else 'Rescheduled' end,case when cover then '授课教师变更' else '课次已调整' end,
 cl.title_en||' · '||l.name||' · '||to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' '||o.timezone,
 coalesce(cl.title_zh,cl.title_en)||' · '||l.name||' · '||to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' '||o.timezone,'/account/family#progress'
 from public.campus_entries e join public.campus_students s on s.id=e.student join public.campus_people a on a.id=s.person
 join public.occurrences o on o.id=e.slot join public.sessions cl on cl.id=o.session_id join public.locations l on l.id=o.location_id
 cross join lateral public.family_members(a.child) f where e.slot=lesson;
 return new;
end $$;
create trigger imported_cover after update of teacher_id on public.lesson_teaching for each row when(old.teacher_id<>new.teacher_id) execute function public.imported_changes();
create trigger imported_move after update of starts_at,ends_at on public.occurrences for each row when(new.status='scheduled' and (old.starts_at<>new.starts_at or old.ends_at<>new.ends_at)) execute function public.imported_changes();
revoke all on function public.imported_changes(),public.register_data(uuid,int),public.register_write(uuid,text,jsonb),public.family_progress(int),public.confirm_lesson(uuid) from public,anon,authenticated;
grant execute on function public.register_data(uuid,int),public.register_write(uuid,text,jsonb),public.family_progress(int),public.confirm_lesson(uuid) to authenticated;

create or replace function public.close_and_replace(p_site uuid,p_class uuid,p_data jsonb) returns int language plpgsql security definer set search_path='' as $$
declare org_id uuid:=public.allowed_campus(p_site); days int:=(p_data->>'days')::int; note text:=btrim(p_data->>'reason');
 o public.occurrences; opt jsonb; at_local timestamp; moment timestamptz; finish timestamptz; fresh uuid; n int:=0; sid uuid; dates text;
begin
 if org_id is null or not public.owns_booking_rules(org_id) or coalesce(days,0) not between 1 and 365 or coalesce(length(note),0) not between 1 and 240
 or coalesce(jsonb_array_length(p_data->'slots'),0) not between 1 and 100 then raise exception 'Invalid closure';end if;
 perform 1 from public.session_locations sl join public.sessions cl on cl.id=sl.session_id join public.programs g on g.id=cl.program_id
 where g.provider_id=org_id and cl.id=p_class and sl.location_id=p_site and cl.status='published' and g.status='published' for update of sl;
 if not found then raise exception 'Invalid class';end if;
 for opt in select value from jsonb_array_elements(p_data->'slots') order by value->>'id' loop
 select * into strict o from public.occurrences where id=(opt->>'id')::uuid and location_id=p_site and session_id=p_class
 and status='scheduled' and starts_at>clock_timestamp() and starts_at=(opt->>'at')::timestamptz and updated_at=(opt->>'version')::timestamptz for update;
 if exists(select from public.enrollments where occurrence_id=o.id) or exists(select from public.campus_entries where slot=o.id and mark<>'unmarked')
 or not (exists(select from public.campus_options where slot=o.id) or exists(select from public.campus_entries where slot=o.id))
 or exists(select from public.lesson_teaching where occurrence_id=o.id and leave_pending)
 then raise exception 'Review lesson first';end if;
 update public.occurrences set status='cancelled',cancellation_reason=note where id=o.id;
 insert into public.campus_closures(original,reason,operator) values(o.id,note,auth.uid());
 end loop;
 for opt in select value from jsonb_array_elements(p_data->'slots') order by value->>'id' loop
 select * into strict o from public.occurrences where id=(opt->>'id')::uuid;
 at_local:=(o.starts_at at time zone o.timezone)+make_interval(days=>days);
 moment:=at_local at time zone o.timezone; finish:=moment+(o.ends_at-o.starts_at);
 if (moment at time zone o.timezone)<>at_local or ((moment-interval '1 hour') at time zone o.timezone)=at_local or
 exists(select from public.occurrences where session_id=p_class and location_id=p_site and status<>'cancelled' and starts_at<finish and ends_at>moment)
 then raise exception 'Conflict or DST' using errcode='23P01';end if;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(p_class,p_site,moment,finish,o.timezone) returning id into fresh;
 insert into public.occurrence_inventory(occurrence_id,capacity,reserved_count)
 select fresh,capacity,reserved_count from public.occurrence_inventory where occurrence_id=o.id and confirmed_count=0 and held_count=0;
 if not found then raise exception 'Inventory changed';end if;
 insert into public.campus_options(student,slot,charge_absent,grace)
 select student,fresh,charge_absent,grace from public.campus_options where slot=o.id;
 insert into public.campus_entries(student,slot,charge_absent)
 select student,fresh,charge_absent from public.campus_entries where slot=o.id order by student;
 update public.campus_entries e set cancel_policy=old.cancel_policy from public.campus_entries old where old.slot=o.id and e.student=old.student and e.slot=fresh;
 update public.campus_queue set slot=fresh,starts=moment where slot=o.id;
 -- A one-off substitute stays with this lesson only. Conflicts roll back the closure.
 perform public.manage_lesson(fresh,'assign',extract(epoch from x.updated_at)::text||':'||coalesce(t.revision::text,''),prior.invitation_id)
 from public.lesson_teaching prior join public.occurrences x on x.id=fresh left join public.lesson_teaching t on t.occurrence_id=x.id
 where prior.occurrence_id=o.id and prior.override_lead;
 update public.campus_closures set replacement=fresh where original=o.id;
 dates:=to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' → '||to_char(at_local,'YYYY-MM-DD HH24:MI')||' '||o.timezone;
 for sid in select student from public.campus_entries where slot=fresh union select student from public.campus_queue where slot=fresh union
 select t.student from public.campus_options t join public.campus_students s on s.id=t.student where t.slot=fresh and s.class_id=p_class and s.campus=p_site loop
 perform public.notify_closure(sid,fresh,dates,note);
 end loop;
 n:=n+1;
 end loop;
 return n;
end $$;
