-- Serialize reschedules against new lesson allocations for the same students.
create function public.guard_family_schedule() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='cancelled' or (old.starts_at=new.starts_at and old.ends_at=new.ends_at) then return new;end if;
 perform 1 from public.campus_entries e join public.campus_students s on s.id=e.student
 join public.campus_people a on a.id=s.person where e.slot=new.id order by a.id for update of a;
 if found and exists(
 select from public.campus_entries e join public.campus_students s on s.id=e.student
 join public.campus_students other on other.person=s.person
 join public.campus_entries booked on booked.student=other.id
 join public.occurrences o on o.id=booked.slot
 where e.slot=new.id and o.id<>new.id and o.status<>'cancelled'
 and new.starts_at<o.ends_at and new.ends_at>o.starts_at
 ) then raise exception 'Student overlap' using errcode='23P01';end if;
 return new;
end $$;
create trigger guard_family_schedule before update of starts_at,ends_at on public.occurrences
 for each row execute function public.guard_family_schedule();

-- Initial CSV allocation cannot substitute for a transfer after invitation or enrollment.
alter function public.campus_move(uuid,uuid,uuid,uuid,uuid[]) rename to campus_initial_assignment;
create function public.campus_move(p_location uuid,p_class uuid,p_destination uuid,p_target uuid,p_students uuid[]) returns int
language plpgsql security definer set search_path='' as $$
declare n int;
begin
 n:=public.campus_initial_assignment(p_location,p_class,p_destination,p_target,p_students);
 perform 1 from public.campus_students s join public.campus_people a on a.id=s.person
 where s.id=any(p_students) order by a.id for update of a;
 if exists(select from public.campus_students s join public.campus_people a on a.id=s.person
 where s.id=any(p_students) and (a.child is not null or a.expires>now() or
 exists(select from public.campus_students b where b.person=s.person and b.id<>s.id) or
 exists(select from public.campus_log h where h.student=s.id and h.action in ('transfer','join'))))
 then raise exception 'Transfer required' using errcode='P0023';end if;
 return n;
end $$;
revoke all on function public.guard_family_schedule(),public.campus_initial_assignment(uuid,uuid,uuid,uuid,uuid[]),public.campus_move(uuid,uuid,uuid,uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.campus_move(uuid,uuid,uuid,uuid,uuid[]) to authenticated;
