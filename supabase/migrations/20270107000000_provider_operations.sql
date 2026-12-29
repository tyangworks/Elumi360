-- Internal reporting only. Never infer the sales agent for pre-migration orders.
create table public.enrollment_agents(
 enrollment_id uuid primary key references public.enrollments on delete cascade,
 agent uuid references public.profiles on delete set null
);
create table public.instructor_marks(
 slot uuid primary key references public.occurrences on delete cascade,
 instructor uuid not null references public.profiles on delete cascade,
 mark text not null check(mark in ('present','late','absent','unmarked')),
 actor uuid references public.profiles on delete set null,
 changed_at timestamptz not null default now(),
 revision uuid not null default gen_random_uuid()
);
alter table public.enrollment_agents enable row level security;
alter table public.instructor_marks enable row level security;
revoke all on public.enrollment_agents,public.instructor_marks from public,anon,authenticated;
create function public.capture_agent() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='confirmed' and (tg_op='INSERT' or old.status is distinct from 'confirmed') then
 insert into public.enrollment_agents(enrollment_id,agent)
 select new.id,m.profile_id from public.family_accounts a join public.provider_memberships m
 on m.provider_id=a.provider_id and m.profile_id=a.assignee and m.status='active'
 where a.provider_id=new.provider_id and a.family_id=new.family_profile_id on conflict do nothing;
 end if;
 return new;
end $$;
create trigger capture_agent after insert or update of status on public.enrollments for each row execute function public.capture_agent();

create function public.mark_instructor(p_org uuid,p_slot uuid,p_token text,p_mark text)
returns void language plpgsql security definer set search_path='' as $$
declare teacher uuid; expected text;
begin
 if public.owns_booking_rules(p_org) is not true then raise exception 'Owner required' using errcode='42501';end if;
 select t.teacher_id,concat(t.revision,'/',o.updated_at,'/',coalesce(a.revision::text,''))
 into strict teacher,expected
 from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs g on g.id=s.program_id
 join public.lesson_teaching t on t.occurrence_id=o.id left join public.instructor_marks a on a.slot=o.id
 where g.provider_id=p_org and o.id=p_slot and o.status in ('scheduled','completed') and o.starts_at<=now()
 for update of o,t;
 -- Check the mark again after waiting for any earlier writer.
 if expected is distinct from p_token or split_part(expected,'/',3) is distinct from coalesce((select revision::text from public.instructor_marks where slot=p_slot),'')
 then raise exception 'Refresh' using errcode='40001';end if;
 insert into public.instructor_marks(slot,instructor,mark,actor) values(p_slot,teacher,p_mark,auth.uid())
 on conflict(slot) do update set instructor=teacher,mark=p_mark,actor=auth.uid(),revision=gen_random_uuid(),changed_at=now();
end $$;
create function public.provider_operations(p_org uuid,p_month text,p_campus text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date:=(now() at time zone 'America/Toronto')::date; first_day date; lo timestamptz; hi timestamptz; campus uuid:=nullif(p_campus,'')::uuid;
begin
 if public.location_is_member(p_org) is not true then raise exception 'Access denied' using errcode='42501';end if;
 if p_month<>'' and p_month !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'Invalid month';end if;
 if campus is not null and not exists(select from public.locations where id=campus and provider_id=p_org) then raise exception 'Invalid campus';end if;
 first_day:=case when p_month='' then date_trunc('month',today)::date else (p_month||'-01')::date end;
 lo:=first_day::timestamp at time zone 'America/Toronto';
 hi:=(first_day+interval '1 month') at time zone 'America/Toronto';
 return (
 with classes as materialized (
 select o.id,o.starts_at,o.ends_at,o.status,o.location_id,g.course_kind,g.title_en,g.title_zh,l.name place,t.teacher_id,t.leave_pending,
 coalesce(case when m.instructor=t.teacher_id then m.mark end,'unmarked') instructor_mark,concat(t.revision,'/',o.updated_at,'/',coalesce(m.revision::text,'')) token
 from public.programs g join public.sessions s on s.program_id=g.id join public.occurrences o on o.session_id=s.id
 left join public.locations l on l.id=o.location_id left join public.lesson_teaching t on t.occurrence_id=o.id
 left join public.instructor_marks m on m.slot=o.id

 where g.provider_id=p_org and o.status in ('scheduled','completed')
 ), orders as materialized (
 select e.id,e.child_id,e.created_at,e.occurrence_id,e.quantity,c.starts_at,c.location_id,c.course_kind,ea.agent,
 coalesce(a.mark,'unmarked') mark,coalesce((e.booking_rules->>'charge_absent')::boolean,false) charge
 from public.enrollments e join classes c on c.id=e.occurrence_id
 left join public.lesson_attendance a on a.enrollment_id=e.id left join public.enrollment_agents ea on ea.enrollment_id=e.id
 where e.provider_id=p_org and e.status='confirmed'
 ), trials as (
 select child_id,min(created_at) filter(where mark in ('present','late')) attended
 from orders where child_id is not null and quantity=1 and course_kind='trial'
 and starts_at>=lo and starts_at<hi and (campus is null or location_id=campus) group by child_id
 ), conversions as (
 select t.child_id,r.agent,r.id from trials t left join lateral (
 select e.agent,e.id from orders e where e.child_id=t.child_id and e.course_kind<>'trial' and e.quantity=1 and e.created_at>t.attended
 order by e.created_at,e.id limit 1) r on true
 ), roster as (
 select occurrence_id,count(*) filter(where mark='unmarked') missing,
 sum(quantity) filter(where mark in ('late','present')) present,
 count(*) filter(where course_kind='pack' and quantity=1 and child_id is not null and (mark in ('late','present') or (charge and mark='absent'))) used
 from orders group by occurrence_id
 ), tasks as (
 select distinct on (family_id) family_id,due,closed from public.admission_events where provider_id=p_org order by family_id,created_at desc
 ), agents as (
 select profile_id uid from public.provider_memberships where provider_id=p_org and status='active'
 union select actor from public.admission_events where provider_id=p_org and created_at>=lo and created_at<hi
 union select agent from conversions where id is not null
 )
 select jsonb_build_object('today',today,'month',to_char(first_day,'YYYY-MM'),'owner',public.owns_booking_rules(p_org),
 'campuses',array(select jsonb_build_object('id',id,'name',name) from public.locations where provider_id=p_org order by name),
 'tasks',jsonb_build_object(
 'open',(select count(*) from public.provider_inquiries where provider_id=p_org and status='open'),
 'due',(select count(*) from tasks where not closed and due<=today),
 'mine',(select count(*) from tasks t join public.family_accounts f on f.family_id=t.family_id where f.provider_id=p_org and f.assignee=auth.uid() and not t.closed and t.due<=today),
 'teacherLeave',(select count(*) from classes where leave_pending),
 'leave',(select count(*) from public.student_learning r join orders e on e.id=r.enrollment_id where r.state='pending'),
 'lessons',(select count(*) from classes where (starts_at at time zone 'America/Toronto')::date=today),
 'attendance',(select count(*) from classes c join roster r on r.occurrence_id=c.id where c.starts_at<=now() and missing>0),
 'teachers',(select count(*) from classes where teacher_id is not null and starts_at<=now() and instructor_mark='unmarked')),
 'inquiries',(select count(*) from public.provider_inquiries where provider_id=p_org and created_at>=lo and created_at<hi),
 'renewed',(select coalesce(sum(h.added),0) from public.pack_changes h join public.course_packs b using(pack_id) join public.programs g on g.id=b.program_id where g.provider_id=p_org and h.kind='renew' and h.created_at>=lo and h.created_at<hi),
 'booked',(select count(*) from trials),'attended',(select count(attended) from trials),'converted',(select count(id) from conversions),
 'staff',array(select jsonb_build_object('id',a.uid,'name',p.display_name,
 'actions',(select count(*) from public.admission_events where provider_id=p_org and actor=a.uid and created_at>=lo and created_at<hi),
 'converted',(select count(*) from conversions where id is not null and agent is not distinct from a.uid)) from agents a left join public.profiles p on p.id=a.uid order by a.uid),
 'classes',array(select jsonb_build_object('id',c.id,'en',title_en,'zh',title_zh,'place',place,'teacher',teacher_id,'name',p.display_name,
 'time',to_char(starts_at at time zone 'America/Toronto','MM-DD HH24:MI'),'minutes',floor(extract(epoch from ends_at-starts_at)/60),
 'started',starts_at<=now(),'pending',coalesce(leave_pending,false),'mark',instructor_mark,'token',token,'missing',coalesce(r.missing,0),'present',coalesce(r.present,0),'used',coalesce(r.used,0))
 from classes c left join roster r on r.occurrence_id=c.id left join public.profiles p on p.id=c.teacher_id
 where starts_at>=lo and starts_at<hi and (campus is null or c.location_id=campus) order by starts_at,c.id))
 );
end $$;
revoke all on function public.capture_agent(),public.mark_instructor(uuid,uuid,text,text),public.provider_operations(uuid,text,text) from public,anon,authenticated;
grant execute on function public.mark_instructor(uuid,uuid,text,text),public.provider_operations(uuid,text,text) to authenticated;
