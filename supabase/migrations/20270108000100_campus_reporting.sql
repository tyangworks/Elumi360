-- Relocate an untouched import before any lessons are allocated.
create function public.campus_move(p_location uuid,p_class uuid,p_destination uuid,p_target uuid,p_students uuid[]) returns int
language plpgsql security definer set search_path='' as $$
declare provider uuid:=public.allowed_campus(p_location); n int;
begin
 if provider is null or public.allowed_campus(p_destination) is distinct from provider or
 (p_location<>p_destination and not public.owns_booking_rules(provider))
 then raise exception 'Access denied' using errcode='42501';end if;
 if coalesce(cardinality(p_students),0) not between 1 and 500 or (p_location=p_destination and p_class=p_target) then raise exception 'Invalid selection';end if;
 perform 1 from public.session_locations where (location_id=p_location and session_id=p_class) or (location_id=p_destination and session_id=p_target) order by location_id,session_id for update;
 if not exists(select from public.sessions s join public.programs g on s.program_id=g.id join public.session_locations sl on sl.session_id=s.id
 where g.provider_id=provider and s.id=p_target and sl.location_id=p_destination and g.status='published' and s.status='published')
 then raise exception 'Invalid destination';end if;
 with moved as (update public.campus_students u set campus=p_destination,class_id=p_target,revision=gen_random_uuid()
 where u.org=provider and campus=p_location and class_id=p_class and id=any(p_students)
 and not exists(select from public.campus_entries where student=u.id)
 and not exists(select from public.campus_log where student=u.id and action='renew') returning u.id)
 insert into public.campus_log(student,campus,class_id,actor,action,delta) select id,p_destination,p_target,auth.uid(),'assign',0 from moved;
 get diagnostics n=row_count;
 if n<>cardinality(p_students) then raise exception 'Allocation already started' using errcode='P0021';end if;
 return n;
end $$;
create index campus_log_student on public.campus_log(student,action);
create index campus_roster_names on public.campus_students(campus,class_id,lower(label) text_pattern_ops);
create index campus_online_roll on public.enrollments(occurrence_id,child_id) where status='confirmed' and quantity=1;
create function public.campus_summary(p_org uuid,p_month text,p_campus text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare mo date:=coalesce((nullif(p_month,'')||'-01')::date,date_trunc('month',now() at time zone 'America/Toronto')::date);
 lo timestamptz:=mo::timestamp at time zone 'America/Toronto'; hi timestamptz:=(mo+interval '1 month') at time zone 'America/Toronto'; loc uuid:=nullif(p_campus,'')::uuid;
begin
 if public.location_is_member(p_org) is not true then raise exception 'Access denied' using errcode='42501';end if;
 return (select jsonb_build_object('importedVisits',count(*) filter(where e.mark in ('late','present')),
 'importedUsed',count(*) filter(where e.mark in ('late','present') or (e.mark='absent' and e.charge_absent)),
 'importedRenewed',(select coalesce(sum(delta),0) from public.campus_log h join public.locations l on l.id=h.campus where l.provider_id=p_org and (loc is null or l.id=loc) and h.action='renew' and h.created_at>=lo and h.created_at<hi))
 from public.campus_entries e join public.occurrences o on o.id=e.slot join public.locations l on l.id=o.location_id
 where l.provider_id=p_org and (loc is null or l.id=loc) and o.status<>'cancelled' and o.starts_at>=lo and o.starts_at<hi);
end $$;
revoke all on function public.campus_move(uuid,uuid,uuid,uuid,uuid[]), public.campus_summary(uuid,text,text) from public,anon,authenticated;
grant execute on function public.campus_move(uuid,uuid,uuid,uuid,uuid[]), public.campus_summary(uuid,text,text) to authenticated;
create or replace function public.campus_page(p_location uuid,p_class uuid,p_slot text,p_query text,p_page int,p_size int,p_month text,p_online boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare provider uuid:=public.allowed_campus(p_location); lesson uuid:=nullif(p_slot,'')::uuid;
 month_start date:=coalesce((nullif(p_month,'')||'-01')::date,date_trunc('month',now() at time zone 'America/Toronto')::date);
 lo timestamptz:=month_start::timestamp at time zone 'America/Toronto'; hi timestamptz:=(month_start+interval '1 month') at time zone 'America/Toronto';
begin
 if provider is null or not exists(select from public.session_locations sl join public.sessions s on s.id=sl.session_id join public.programs g on g.id=s.program_id where sl.location_id=p_location and sl.session_id=p_class and g.provider_id=provider)
 then raise exception 'Denied' using errcode='42501';end if;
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
