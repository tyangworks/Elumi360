-- Rebind only confirmed visitors when the replacement roster has been copied.
create index exchange_target_state on public.makeup_requests(target,state,student);
create index exchange_source_state on public.makeup_requests(source,state);
create function public.rebind_visitors() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.replacement is not null or new.replacement is null then return new;end if;
 if exists(select from public.makeup_requests q join public.campus_entries e on e.student=q.student and e.slot=new.original
 where q.target=new.original and q.state='booked' and not exists(select from public.campus_entries a where a.student=q.student and a.slot=new.replacement))
 then raise exception 'Missing visiting seat';end if;
 update public.makeup_requests q set target=o.id,at_target=o.starts_at
 from public.occurrences o where o.id=new.replacement and q.target=new.original and q.state='booked'
 and exists(select from public.campus_entries e where e.student=q.student and e.slot=o.id);
 with stale as (
 update public.makeup_requests set state='withdrawn' where state in ('pending','approved') and new.original in(source,target) returning child
 )
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select distinct m,'system','Makeup request closed','补课申请已关闭','Schedule changed. Check your booking and apply again if needed.','课次已调整，请核对当前预约，按需重新申请。','/account/family#claims'
 from stale cross join lateral public.family_members(child) m;
 return new;
end $$;
create trigger follow_visitors after update of replacement on public.campus_closures for each row execute function public.rebind_visitors();

create function public.visiting_access(lesson uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from public.occurrences o join public.locations l on l.id=o.location_id and l.status='active'
 where o.id=lesson and o.status in ('scheduled','completed') and (
 public.current_campus_lead(l.id,auth.uid()) or exists(
 select from public.lesson_teaching t join public.provider_invitations i on i.id=t.invitation_id
 where t.occurrence_id=o.id and t.teacher_id=auth.uid() and i.accepted_by_profile_id=auth.uid() and i.provider_id=l.provider_id
 and i.teacher_location_id=l.id and i.status='accepted' and not t.leave_pending)))
$$;
create function public.visiting_roll(p_page int) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',q.id,'slot',o.id,'at',o.starts_at,'student',s.label,'site',l.name,'session',cl.title_en,'zh',cl.title_zh,'started',o.starts_at<=now())
 from public.makeup_requests q join public.campus_students s on s.id=q.student
 join public.campus_entries e on e.student=s.id and e.slot=q.target and e.mark='unmarked'
 join public.occurrences o on o.id=q.target join public.locations l on l.id=o.location_id and l.provider_id=s.org join public.sessions cl on cl.id=o.session_id
 where p_page between 1 and 100000 and q.state='booked' and public.visiting_access(o.id) and not public.child_access(q.child)
 order by o.starts_at,q.id limit 21 offset (greatest(1,least(p_page,100000))-1)*20))
$$;
create function public.mark_visitor(p_request uuid,p_slot uuid) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students; q public.makeup_requests; o public.occurrences;
begin
 select s.* into strict r from public.campus_students s join public.makeup_requests x on x.student=s.id where x.id=p_request for update of s;
 select * into strict o from public.occurrences where id=p_slot and starts_at<=now() and status in ('scheduled','completed') for share;
 select * into strict q from public.makeup_requests where id=p_request and target=o.id and state='booked' for update;
 perform 1 from public.lesson_teaching where occurrence_id=o.id for share;
 perform 1 from public.provider_invitations where teacher_location_id=o.location_id and accepted_by_profile_id=auth.uid() and status='accepted' for share;
 perform 1 from public.campus_leads a join public.provider_invitations i on i.id=a.invitation_id where i.teacher_location_id=o.location_id and i.accepted_by_profile_id=auth.uid() for share of a;
 if not public.visiting_access(o.id) or public.child_access(q.child) or not exists(select from public.locations where id=o.location_id and provider_id=r.org)
 or not exists(select from public.campus_people where id=r.person and child=q.child)
 then raise exception 'Unauthorized' using errcode='42501';end if;
 update public.campus_entries set mark='present',actor=auth.uid(),revision=gen_random_uuid() where student=r.id and slot=o.id and mark='unmarked';
 if not found then raise exception 'Already marked' using errcode='P0031';end if;
 if r.credits<1 or r.credits-1<(select count(*) from public.campus_entries e join public.occurrences z on z.id=e.slot where e.student=r.id and e.mark='unmarked' and z.status<>'cancelled')
 then raise exception 'Insufficient' using errcode='P0020';end if;
 update public.campus_students set credits=credits-1,revision=gen_random_uuid() where id=r.id;
 insert into public.campus_log(student,campus,class_id,actor,action,delta,slot)
 values(r.id,o.location_id,o.session_id,auth.uid(),'present',-1,o.id);
end $$;
revoke all on function public.rebind_visitors(),public.visiting_access(uuid),public.visiting_roll(int),public.mark_visitor(uuid,uuid) from public,anon,authenticated;
grant execute on function public.visiting_roll(int),public.mark_visitor(uuid,uuid) to authenticated;

-- Real booking deadlines apply even if the scheduled sweep is delayed.
create function public.close_due_exchanges() returns int language plpgsql security definer set search_path='' as $$
declare n int;
begin
 with due as (
 select q.id from public.makeup_requests q join public.campus_students s on s.id=q.student
 join public.occurrences o on o.id=q.source join public.occurrences x on x.id=q.target
 left join public.campus_entries e on e.student=q.student and e.slot=q.source
 where q.state in ('pending','approved') and (e.revision is distinct from q.version or o.status<>'scheduled' or x.status<>'scheduled'
 or o.starts_at<>q.at_source or x.starts_at<>q.at_target or x.starts_at<=now() or not public.campus_cutoff(s.org,e.cancel_policy,o.starts_at))
 order by q.created_at limit 500 for update of q skip locked
 ), closed as (
 update public.makeup_requests q set state='withdrawn' from due where q.id=due.id returning q.child
 ), sent as (
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select distinct m,'system','Request expired','补课申请已失效','Deadline passed or class changed. Check your schedule.','已过截止时间或课次已变更，请核对原预约。','/account/family#claims'
 from closed cross join lateral public.family_members(child) m returning id)
 select count(*) into n from closed;
 return n;
end $$;
revoke all on function public.close_due_exchanges() from public,anon,authenticated;
select cron.schedule('elumi-close-due-exchanges','* * * * *','select public.close_due_exchanges()');

create or replace function public.exchange_action(kind text,ref uuid,payload jsonb) returns void language plpgsql security definer set search_path='' as $$
declare q public.makeup_requests;r public.campus_students;k uuid;actor uuid:=auth.uid(); sid uuid;v uuid;
begin
 if kind='apply' then sid:=ref;q.source:=(payload->>'slot')::uuid;q.target:=(payload->>'target')::uuid;
 else select student into strict sid from public.makeup_requests where id=ref;end if;
 select * into strict r from public.campus_students where id=sid for update;
 select child into strict k from public.campus_people where id=r.person and child is not null for update;
 if kind<>'apply' then select * into strict q from public.makeup_requests where id=ref for update;end if;
 if kind in ('approve','decline','present') then
 if not public.is_campus_owner(r.org,actor) or actor=q.applicant or public.child_access(k) then raise exception 'Owner required';end if;
 else
 perform 1 from public.child_delegates where child=k and member=actor for share;
 if not public.child_access(k) then raise exception 'Guardian required';end if;
 end if;
 if kind='withdraw' and q.state in ('pending','approved') then
 update public.makeup_requests set state='withdrawn' where id=ref;return;end if;
 if k is distinct from q.child and kind<>'apply' then raise exception 'Family changed';end if;
 if kind='present' and q.state='booked' then
 select revision into strict v from public.campus_entries where student=sid and slot=q.target and mark='unmarked' for update;
 perform public.correct_imported(sid,q.target,v,'present','Visiting makeup attendance');return;
 end if;
 -- Avoid queuing repeated attempts on an already full lesson. Recheck under locks below.
 if kind='book' and (q.state<>'approved' or coalesce(public.campus_space(q.target),0)<1) then
 raise exception 'Refresh availability' using errcode='P0031';end if;
 perform 1 from public.occurrences where id in(q.source,q.target) order by id for update;
 if kind='apply' then
 select e.revision,o.starts_at,x.starts_at,extract(epoch from x.ends_at-x.starts_at)/60 into strict q.version,q.at_source,q.at_target,q.minutes
 from public.campus_entries e join public.occurrences o on o.id=e.slot join public.occurrences x on x.id=q.target
 where e.student=sid and e.slot=q.source and e.revision=(payload->>'version')::uuid and x.starts_at=(payload->>'time')::timestamptz;
 end if;
 if kind is distinct from 'decline' and not exists(select from public.campus_entries e join public.occurrences o on o.id=e.slot
 join public.occurrences x on x.id=q.target where e.student=sid and e.slot=q.source and e.revision=q.version and o.starts_at=q.at_source and x.starts_at=q.at_target
 and o.starts_at>clock_timestamp()+make_interval(hours=>coalesce((coalesce(e.cancel_policy,public.read_booking_rules(r.org))->>'cancel_hours')::int,0))
 and x.ends_at-x.starts_at=make_interval(mins=>q.minutes) and x.starts_at>clock_timestamp()
 and jsonb_array_length(public.exchange_choices(sid,q.source,q.target))>0)
 then raise exception 'Refresh availability' using errcode='P0031';end if;
 if kind='apply' then
 insert into public.makeup_requests(student,source,target,version,child,applicant,at_source,at_target,minutes)
 values(sid,q.source,q.target,q.version,k,actor,q.at_source,q.at_target,q.minutes);
 elsif kind in ('approve','decline') and q.state='pending' then
 if kind='approve' and not exists(select from public.family_members(k) m where m=q.applicant) then raise exception 'Applicant changed';end if;
 update public.makeup_requests set state=case when kind='approve' then 'approved' else 'declined' end,reviewer=actor,reviewed_at=now() where id=ref;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select m,'system','Makeup request','补课审批',case when kind='approve' then 'Approved. Confirm your seat in Family.' else 'Declined. Original booking kept.' end,
 case when kind='approve' then '已批准，请到家庭页面确认预约，名额以确认时为准。' else '未批准，原课次保留。' end,'/account/family#claims' from public.family_members(k) m;
 elsif kind='book' and q.state='approved' and public.is_campus_owner(r.org,q.reviewer) then
 update public.makeup_requests set state='booked',booked_at=now() where id=ref;
 perform public.release_campus_seat(sid,jsonb_build_object('slot',q.source,'at',q.at_source,'version',q.version),'swap');
 insert into public.campus_entries(student,slot,charge_absent,actor) values(sid,q.target,coalesce((public.read_booking_rules(r.org)->>'charge_absent')::boolean,false),actor);
 perform public.campus_event(sid,q.target,'reserve');
 else raise exception 'Invalid action';end if;
end $$;
