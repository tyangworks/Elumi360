create table public.makeup_requests(
 id uuid primary key default gen_random_uuid(),student uuid not null references public.campus_students,
 source uuid not null references public.occurrences,target uuid not null references public.occurrences,
 version uuid not null,child uuid not null references public.family_children,applicant uuid not null,
 at_target timestamptz not null,at_source timestamptz not null,minutes int not null,
 state text not null default 'pending' check(state in ('pending','approved','declined','booked','withdrawn')),
 reviewer uuid,created_at timestamptz not null default now(),reviewed_at timestamptz, booked_at timestamptz);
alter table public.makeup_requests enable row level security;
revoke all on public.makeup_requests from public,anon,authenticated;
create unique index single_makeup_application on public.makeup_requests(student,source) where state in ('pending','approved');
create index makeup_queue_idx on public.makeup_requests(state,created_at,id);
create index notification_seek on public.notifications(profile_id,created_at desc,id desc);
create index unread_seek on public.notifications(profile_id,created_at desc,id desc) where read_at is null;
create index makeup_candidates on public.occurrences(session_id,starts_at) where status='scheduled';
create index makeup_options_slot on public.campus_options(slot);
create index makeup_balances on public.campus_log(student) include(delta);
create index makeup_student_class on public.campus_students(org,campus,class_id,id);
create index makeup_entries_pending on public.campus_entries(student,slot) where mark='unmarked';

create function public.exchange_choices(sid uuid,old_id uuid,dest uuid default null) returns jsonb language sql stable set search_path='' as $$
 select to_jsonb(array(
 select jsonb_build_object('slot',o.id,'at',o.starts_at,'label',l.name||' · '||cl.title_en,'minutes',extract(epoch from o.ends_at-o.starts_at)/60)
 from public.campus_students s join public.campus_people a on a.id=s.person
 join public.campus_entries e on e.student=s.id and e.slot=old_id
 join public.campus_closures h on h.replacement=old_id join public.occurrences initial on initial.id=h.original
 join public.occurrences prev on prev.id=old_id
 join public.sessions home on home.id=s.class_id join public.programs g on g.id=home.program_id and g.provider_id=s.org
 join public.providers p on p.id=s.org and p.status='active'
 join public.sessions cl on cl.program_id=g.id and cl.status='published'
 join public.occurrences o on o.session_id=cl.id join public.locations l on l.id=o.location_id and l.provider_id=s.org and l.status='active'
 cross join lateral (select coalesce(e.cancel_policy,public.read_booking_rules(s.org)) rules) settings
 where s.id=sid and g.status='published' and a.child is not null and e.mark='unmarked' and prev.status='scheduled' and prev.starts_at>now()
 and (dest is null or dest=o.id) and (o.session_id<>s.class_id or o.location_id<>s.campus)
 and public.campus_cutoff(s.org,e.cancel_policy,prev.starts_at) and coalesce((rules->>'allow_makeup')::boolean,true)
 and o.status='scheduled' and o.starts_at>greatest(now(),initial.starts_at) and o.ends_at-o.starts_at=prev.ends_at-prev.starts_at
 and ((rules->>'makeup_days') is null or o.starts_at<=initial.starts_at+make_interval(days=>(rules->>'makeup_days')::int))
 and public.campus_space(o.id)>0 and not exists(select from public.campus_queue where slot=o.id and deadline is null)
 and not exists(select from public.campus_people f join public.campus_students t on t.person=f.id join public.campus_entries booked on booked.student=t.id
 join public.occurrences x on x.id=booked.slot where f.child=a.child and x.id<>old_id and x.status<>'cancelled' and x.starts_at<o.ends_at and o.starts_at<x.ends_at)
 and not exists(select from public.enrollments w join public.occurrences x on x.id=w.occurrence_id where w.child_id=a.child and w.status in ('confirmed','pending_payment')
 and x.status<>'cancelled' and x.starts_at<o.ends_at and o.starts_at<x.ends_at)
 order by o.starts_at,o.id limit 10))
$$;

create or replace function public.campus_statement(p_student uuid,p_owner boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb:=public.statement_before_makeup(p_student,p_owner);
begin
 if p_owner then return base;end if;
 return jsonb_set(base,'{entries}',to_jsonb(array(select case when h.original is null then j.item else j.item||jsonb_build_object(
 'makeups',public.makeup_times(p_student,h.replacement),'choices',public.exchange_choices(p_student,h.replacement),
 'application',(select jsonb_build_object('id',q.id,'state',q.state,'at',q.at_target,'label',l.name||' · '||cl.title_en)
 from public.makeup_requests q join public.occurrences o on o.id=q.target join public.sessions cl on cl.id=o.session_id join public.locations l on l.id=o.location_id
 where q.student=p_student and q.source=h.replacement and q.state in ('pending','approved') and public.child_access(q.child))) end
 from jsonb_array_elements(base->'entries') with ordinality j(item,seq) left join public.campus_closures h on h.replacement=(j.item->>'slot')::uuid order by j.seq)));
end $$;

create function public.exchange_action(kind text,ref uuid,payload jsonb) returns void language plpgsql security definer set search_path='' as $$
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
 perform 1 from public.occurrences where id in(q.source,q.target) order by id for update;
 if kind='apply' then
 select e.revision,o.starts_at,x.starts_at,extract(epoch from x.ends_at-x.starts_at)/60 into strict q.version,q.at_source,q.at_target,q.minutes
 from public.campus_entries e join public.occurrences o on o.id=e.slot join public.occurrences x on x.id=q.target
 where e.student=sid and e.slot=q.source and e.revision=(payload->>'version')::uuid and x.starts_at=(payload->>'time')::timestamptz;
 end if;
 if kind is distinct from 'decline' and not exists(select from public.campus_entries e join public.occurrences o on o.id=e.slot
 join public.occurrences x on x.id=q.target where e.student=sid and e.slot=q.source and e.revision=q.version and o.starts_at=q.at_source and x.starts_at=q.at_target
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

create function public.exchange_queue(p_org uuid,p_page int) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',q.id,'student',s.id,'code',s.code,'label',s.label,'title',cl.title_en,'zh',cl.title_zh,'site',l.name,'state',q.state,'at',o.starts_at,
 'reason',q.minutes||' min · 1:1','can',q.state='booked' and o.starts_at<=now())
 from public.makeup_requests q join public.campus_students s on s.id=q.student
 join public.campus_people a on a.id=s.person and a.child=q.child
 join public.occurrences o on o.id=q.target join public.sessions cl on cl.id=o.session_id join public.locations l on l.id=o.location_id
 where s.org=p_org and public.is_campus_owner(p_org,auth.uid()) and p_page between 1 and 100000
 and ((q.state='pending' and q.at_source>now() and q.at_target>now() and exists(select from public.campus_entries where student=s.id and slot=q.source and revision=q.version))
 or (q.state='booked' and o.status<>'cancelled' and exists(select from public.campus_entries where student=s.id and slot=q.target and mark='unmarked')))
 order by q.state desc,o.starts_at,q.id limit 21 offset (greatest(1,least(p_page,100000))-1)*20))
$$;
create table public.campus_nudges(ref uuid,recipient uuid,day date default current_date,primary key(ref,recipient,day));
alter table public.campus_nudges enable row level security;
revoke all on public.campus_nudges from public,anon,authenticated;
create function public.review_batch(kind text,items jsonb) returns int language plpgsql security definer set search_path='' as $$
declare item jsonb;sid uuid;ref_id uuid;r public.campus_students;x public.credit_reviews;person uuid;cnt int:=0;
begin
 if jsonb_array_length(items) not between 1 and 20 then raise exception 'Invalid batch';end if;
 for item in select value from jsonb_array_elements(items) order by value->>'student',value->>'id' loop
 sid:=(item->>'student')::uuid;ref_id:=(item->>'id')::uuid;
 if kind in ('accepted','rejected') then
 perform public.decide_credits(sid,jsonb_build_object('id',ref_id,'action',kind));cnt:=cnt+1;
 elsif kind in ('approve','decline') then
 perform public.exchange_action(kind,ref_id,'{}');cnt:=cnt+1;
 else
 select * into strict r from public.campus_students where id=sid and public.allowed_campus(campus)=org for share;
 if kind='receipt' then
 for person in select n.profile_id from public.closure_receipts rc join public.notifications n on n.id=rc.note
 join public.campus_people a on a.id=r.person and a.child=rc.child join public.occurrences o on o.id=rc.lesson
 where rc.student=sid and rc.lesson=ref_id and rc.acknowledged is null and public.allowed_campus(o.location_id)=r.org
 and n.profile_id in (select public.family_members(rc.child)) for update of rc loop
 insert into public.campus_nudges(ref,recipient) values(ref_id,person) on conflict do nothing;
 if found then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 values(person,'system','Reminder','回执提醒','Please acknowledge the class change.','请在通知中心确认停课安排。','/account/notifications');cnt:=cnt+1;
 end if;end loop;
 elsif kind='nudge' then
 select * into strict x from public.credit_reviews where id=ref_id and student=sid and requested=auth.uid() and decision='pending' and revision=r.revision and campus=r.campus for share;
 for person in select profile_id from public.provider_memberships where provider_id=r.org and status='active' and role='owner' and public.current_campus_lead(r.campus,auth.uid())
 union select accepted_by_profile_id from public.provider_invitations where teacher_location_id=r.campus and public.current_campus_lead(r.campus,accepted_by_profile_id) and public.owns_booking_rules(r.org)
 loop
 if person=auth.uid() then continue;end if;
 insert into public.campus_nudges(ref,recipient) values(ref_id,person) on conflict do nothing;
 if found then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 values(person,'system','Review pending','审批催办','Review requested for a credit adjustment.','请在审批中心复核课时调整。','/provider/campus#approvals');cnt:=cnt+1;
 end if;end loop;
 else raise exception 'Invalid action';end if;
 end if;end loop;return cnt;
end $$;

revoke all on function public.exchange_choices(uuid,uuid,uuid),public.exchange_action(text,uuid,jsonb),public.exchange_queue(uuid,int),public.review_batch(text,jsonb) from public,anon,authenticated;
grant execute on function public.exchange_action(text,uuid,jsonb),public.exchange_queue(uuid,int),public.review_batch(text,jsonb) to authenticated;

create or replace function public.inbox_tasks() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('receipts',array(
 select jsonb_build_object('id',n.id,'enBody',n.body_en,'zhBody',n.body_zh,'ack',r.acknowledged,'child',c.display_name,'campus',l.name,'course',cl.title_en,'zh',cl.title_zh)
 from public.notifications n join public.closure_receipts r on r.note=n.id join public.campus_students s on s.id=r.student
 join public.campus_people a on a.id=s.person and a.child=r.child join public.family_children c on c.id=r.child
 join public.occurrences o on o.id=r.lesson join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 where n.profile_id=auth.uid() and public.child_access(r.child) order by (r.acknowledged is null) desc,n.created_at desc,n.id limit 20),
 'checks',array(select jsonb_build_object('id',q.id,'child',c.display_name,'provider',p.name,'until',q.expires,'approved',v.approved)
 from public.name_votes v join public.name_checks q on q.id=v.request join public.family_children c on c.id=q.child
 join public.campus_students s on s.id=q.student join public.campus_people a on a.id=s.person and a.child=q.child join public.providers p on p.id=s.org
 where v.guardian=auth.uid() and public.child_access(q.child) and q.state='pending' and q.expires>now() order by q.created_at))
$$;

-- A cancelled or swapped source can never authorize a later reservation.
create function public.withdraw_obsolete_exchange() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.makeup_requests set state='withdrawn' where student=old.student and source=old.slot and state in ('pending','approved');
 return old;
end $$;
revoke all on function public.withdraw_obsolete_exchange() from public,anon,authenticated;
create trigger withdraw_obsolete_exchange after delete on public.campus_entries for each row execute function public.withdraw_obsolete_exchange();

-- Resolve scoped permissions once per campus instead of once per student.

create or replace function public.org_inbox(p_org uuid,p_view text,p_page int) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare boss boolean:=public.owns_booking_rules(p_org);
begin
 if p_page not between 1 and 100000 or p_page is null or p_view not in ('pending','issues','history','checks','receipts') then raise exception 'Bad page';end if;
 return to_jsonb(array(
 with sites as materialized (select id,name from public.locations where provider_id=p_org and public.allowed_campus(id)=p_org), roster as not materialized (
 select s.id,s.code,s.label,s.revision,s.credits,s.campus,l.name site,cl.title_en title,cl.title_zh zh
 from public.campus_students s join sites l on l.id=s.campus join public.sessions cl on cl.id=s.class_id
 where s.org=p_org
 ), items as (
 select r.id,x.created_at stamp,jsonb_build_object('id',x.id,'reason',x.reason,'before',x.before_units,'delta',x.delta,
 'state',case when x.decision='pending' and r.revision<>x.revision then 'stale' else x.decision end,
 'mine',x.requested=auth.uid(),'can',x.requested<>auth.uid() and (boss or public.is_campus_owner(p_org,x.requested))) detail
 from roster r join public.credit_reviews x on x.student=r.id and x.campus=r.campus
 where (p_view='pending' and x.decision='pending' and r.revision=x.revision) or (p_view='history' and (x.decision<>'pending' or r.revision<>x.revision))
 union all
 select r.id,null,jsonb_build_object('id',r.id,'state','issue','before',r.credits,'delta',v.amount-r.credits,'version',r.revision)
 from roster r cross join lateral (select coalesce(sum(delta),0) amount from public.campus_log where student=r.id) v
 where p_view='issues' and v.amount<>r.credits and not exists(select from public.credit_reviews x where x.student=r.id and x.revision=r.revision and x.decision='pending')
 union all
 select r.id,q.created_at,jsonb_build_object('id',q.id,'reason',a.code,'state',case when q.state='pending' and q.expires<=now() then 'expired' else q.state end,
 'yes',(select count(*) from public.name_votes where request=q.id and approved is true),'total',(select count(*) from public.name_votes where request=q.id))
 from roster r join public.name_checks q on q.student=r.id join public.campus_people a on a.id=q.secondary where p_view='checks' and boss
 union all
 select r.id,o.starts_at,jsonb_build_object('id',o.id,'state','receipts','total',count(*),'yes',count(rc.acknowledged),'seen',count(n.read_at))
 from roster r join public.closure_receipts rc on rc.student=r.id join public.notifications n on n.id=rc.note join public.occurrences o on o.id=rc.lesson
 where p_view='receipts' and public.allowed_campus(o.location_id)=p_org group by r.id,o.id
 )
 select i.detail||jsonb_build_object('student',r.id,'code',r.code,'label',r.label,'site',r.site,'title',r.title,'zh',r.zh,'at',i.stamp)
 from items i join roster r on r.id=i.id order by i.stamp desc,r.id,i.detail->>'id' limit 21 offset (p_page-1)*20));
end $$;
