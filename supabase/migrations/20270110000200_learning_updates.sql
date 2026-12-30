create or replace function public.learning_history(p_student uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(
 select jsonb_build_object('child',c.display_name,'course',g.title_en,'zh',g.title_zh,'at',o.starts_at,'campus',coalesce(l.name,'—'),
 'mark',case when o.status='cancelled' then 'cancelled' when e.status='confirmed' then coalesce(m.mark,'unmarked') else e.status end,
 'source','online','slot',o.id)
 from public.enrollments e join public.family_children c on c.id=e.child_id and e.family_profile_id=c.profile_id
 join public.occurrences o on o.id=e.occurrence_id left join public.locations l on l.id=o.location_id
 join public.programs g on g.id=e.program_id left join public.lesson_attendance m on m.enrollment_id=e.id
 where e.quantity=1 and ((p_student is null and public.child_access(c.id)) or exists(
 select from public.campus_students s join public.campus_people a on a.id=s.person
 where s.id=p_student and a.child=c.id and a.org=e.provider_id and a.recipient=c.profile_id and public.allowed_campus(s.campus)=s.org and public.owns_booking_rules(s.org)))
 order by o.starts_at desc))
$$;
create or replace function public.registration_history(p_student uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.learning_history(p_student)||to_jsonb(array(
 select jsonb_build_object('child',s.label,'course',cl.title_en,'zh',cl.title_zh,'at',o.starts_at,'campus',l.name,
 'mark','offered','source','import','slot',o.id)
 from public.campus_options opt join public.campus_students s on s.id=opt.student
 join public.occurrences o on o.id=opt.slot join public.sessions cl on cl.id=o.session_id join public.locations l on l.id=o.location_id
 where s.id=p_student and public.owns_booking_rules(s.org) and public.allowed_campus(s.campus)=s.org
 and s.class_id=cl.id and s.campus=l.id and o.status='scheduled' and o.starts_at>now()
 and not exists(select from public.campus_entries e where e.student=s.id and e.slot=o.id)
 ))||to_jsonb(array(
 select jsonb_build_object('child',s.label,'course',g.title_en||' · '||cl.title_en,'zh',g.title_zh||' · '||cl.title_zh,'at',o.starts_at,'campus',l.name,
 'mark',case when o.status='cancelled' then 'cancelled' else e.mark end,'source','import','slot',o.id,'revision',e.revision,
 'canMark',o.starts_at<=now() and o.status in ('scheduled','completed'))
 from public.campus_students s join public.campus_entries e on e.student=s.id join public.occurrences o on o.id=e.slot
 join public.sessions cl on cl.id=o.session_id join public.programs g on g.id=cl.program_id join public.locations l on l.id=o.location_id
 where s.id=p_student and public.owns_booking_rules(s.org) and public.allowed_campus(s.campus)=s.org order by o.starts_at desc))
$$;
-- Avoid personal data in notifications that may remain after revocation.
create function public.notify_shared_family() returns trigger language plpgsql security definer set search_path='' as $$
declare en text; zh text;
begin
 if new.action='reserve' then en:='A lesson was booked. Check the date and campus.';zh:='已预约上课，请核对时间和校区。';
 elsif new.action='transfer' then en:='Class changed. Existing bookings keep their original time and location.';zh:='已转班。保留的预约仍按原时间和地点上课。';
 elsif new.correction_note is not null then en:='Attendance was recorded or corrected. Check your credits.';zh:='考勤已记录或更正，请核对课时余额。';
 else return new;end if;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select distinct recipients.uid,'system','Learning update','学习动态',en,zh,'/account/family#claims'
 from public.campus_students s join public.campus_people a on a.id=s.person
 join public.family_children c on c.id=a.child and c.profile_id=a.recipient
 cross join lateral (select c.profile_id uid union all select member from public.child_delegates where child=c.id and accepted is not null) recipients
 where s.id=new.student;
 return new;
end $$;
revoke all on function public.notify_shared_family() from public,anon,authenticated;
create trigger notify_shared_family after insert on public.campus_log for each row
 when (new.action in ('transfer','reserve') or new.correction_note is not null) execute function public.notify_shared_family();
notify pgrst,'reload schema';
