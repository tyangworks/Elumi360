create function public.family_learning() returns jsonb language sql stable security definer set search_path='' as $$
 select public.learning_history(null)
$$;
revoke all on function public.family_learning(),public.learning_history(uuid) from public,anon,authenticated;
grant execute on function public.family_learning() to authenticated;

-- Recheck the other calendar when an already booked lesson moves.
create function public.shared_reschedule() returns trigger language plpgsql security definer set search_path='' as $$
declare kid uuid;
begin
 if new.status='cancelled' or (new.starts_at=old.starts_at and new.ends_at=old.ends_at) then return new;end if;
 for kid in
 select c.id from public.family_children c where c.id in (
 select e.child_id from public.enrollments e where e.occurrence_id=new.id and e.status in ('confirmed','pending_payment')
 union select a.child from public.campus_people a join public.campus_students s on s.person=a.id
 join public.campus_entries e on e.student=s.id where e.slot=new.id
 ) order by c.id for update loop
 if exists(select from public.campus_people a join public.campus_students s on s.person=a.id
 join public.campus_entries e on e.student=s.id join public.occurrences o on o.id=e.slot
 where a.child=kid and o.id<>new.id and o.status<>'cancelled' and o.starts_at<new.ends_at and o.ends_at>new.starts_at)
 or (exists(select from public.campus_entries where slot=new.id) and exists(
 select from public.enrollments e join public.occurrences o on o.id=e.occurrence_id where e.child_id=kid
 and e.status in ('confirmed','pending_payment') and o.status<>'cancelled' and o.starts_at<new.ends_at and o.ends_at>new.starts_at))
 then raise exception 'Student overlap' using errcode='23P01';end if;
 end loop;
 return new;
end $$;
revoke all on function public.shared_reschedule() from public,anon,authenticated;
create trigger shared_reschedule before update of starts_at,ends_at on public.occurrences for each row execute function public.shared_reschedule();
notify pgrst,'reload schema';
