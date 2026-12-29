-- Outstanding items are independent of the selected historical month.
alter function public.provider_operations(uuid,text,text) rename to operations_month;
revoke all on function public.operations_month(uuid,text,text) from public,anon,authenticated;
create function public.provider_operations(p_org uuid,p_month text,p_campus text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 base jsonb:=public.operations_month(p_org,p_month,p_campus);
 day_start date:=(base->>'today')::date;
 month_start date:=((base->>'month')||'-01')::date;
begin
 return base || (with inquiries as (
 select family_profile_id family,min(created_at) first_contact from public.provider_inquiries
 where provider_id=p_org and created_at>=month_start::timestamp at time zone 'America/Toronto'
 and created_at<(month_start+interval '1 month') at time zone 'America/Toronto' group by family_profile_id
 ), followed as (
 select i.family,min(a.created_at) contacted from inquiries i join public.admission_events a on a.family_id=i.family
 where a.provider_id=p_org and a.created_at>=i.first_contact group by i.family
 ), journey as (
 select e.family_profile_id family,e.child_id,e.created_at,g.course_kind,a.mark
 from followed f join public.enrollments e on e.family_profile_id=f.family and e.created_at>=f.contacted
 join public.programs g on g.id=e.program_id join public.occurrences o on o.id=e.occurrence_id
 left join public.lesson_attendance a on a.enrollment_id=e.id
 where e.provider_id=p_org and e.status='confirmed' and e.quantity=1 and e.child_id is not null and o.status<>'cancelled'
 ), trials as (
 select * from journey where course_kind='trial'
 ), visits as (
 select * from trials where mark in ('present','late')
 ), todo as (
 select o.id,g.title_en,g.title_zh,l.name,o.starts_at at time zone 'America/Toronto' local_start,
 t.leave_pending,coalesce(t.teacher_id is not null and o.starts_at<=now() and coalesce(a.mark,'unmarked')='unmarked',false) missing,
 o.starts_at<=now() and exists(select from public.enrollments e left join public.lesson_attendance r on r.enrollment_id=e.id
 where e.occurrence_id=o.id and e.status='confirmed' and coalesce(r.mark,'unmarked')='unmarked') rollcall
 from public.programs g join public.sessions s on s.program_id=g.id join public.occurrences o on o.session_id=s.id
 left join public.locations l on l.id=o.location_id left join public.lesson_teaching t on t.occurrence_id=o.id
 left join public.instructor_marks a on a.slot=o.id and a.instructor=t.teacher_id
 where g.provider_id=p_org and o.status in ('scheduled','completed')
 )
 select jsonb_build_object(
 'pipeline',jsonb_build_array((select count(*) from inquiries),(select count(*) from followed),(select count(distinct family) from trials),
 (select count(distinct family) from visits),(select count(distinct v.family) from visits v join journey r on r.child_id=v.child_id and r.family=v.family and r.course_kind<>'trial' and r.created_at>v.created_at)),
 'agenda',array(select jsonb_build_object('id',id,'en',title_en,'zh',title_zh,'place',name,'time',to_char(local_start,'YYYY-MM-DD HH24:MI'),
 'pending',coalesce(leave_pending,false),'missing',missing,'rollcall',rollcall)
 from todo where local_start::date=day_start or leave_pending or missing or rollcall
 order by (local_start::date=day_start) desc,local_start desc,id)));
end $$;
revoke all on function public.provider_operations(uuid,text,text) from public,anon,authenticated;
grant execute on function public.provider_operations(uuid,text,text) to authenticated;
