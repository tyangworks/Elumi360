-- Delegation never transfers profile ownership or billing rights.
create table public.child_delegates(
 id uuid primary key default gen_random_uuid(), child uuid not null references public.family_children on delete cascade,
 member uuid not null references public.profiles on delete cascade,
 accepted timestamptz, expires timestamptz not null default now()+interval '168 hours',
 unique(child,member)
);
create index delegate_member on public.child_delegates(member);
create table public.campus_options(
 slot uuid references public.occurrences,student uuid references public.campus_students,
 charge_absent boolean not null,primary key(student,slot)
);
alter table public.child_delegates enable row level security;
alter table public.campus_options enable row level security;
revoke all on public.child_delegates,public.campus_options from public,anon,authenticated;

create function public.guardians() returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',d.id,'mine',c.profile_id=auth.uid(),
 'child',case when d.accepted is not null or c.profile_id=auth.uid() then c.display_name end,
 'email',case when c.profile_id=auth.uid() then u.email end,
 'owner',p.display_name,'active',d.accepted is not null,'expired',d.accepted is null and d.expires<=now())
 from public.child_delegates d join public.family_children c on c.id=d.child join public.profiles p on p.id=c.profile_id
 join auth.users u on u.id=d.member where auth.uid() in (c.profile_id,d.member) order by d.id))
$$;
create function public.manage_guardian(p_id uuid,p_action text,p_email text) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); target uuid;
begin
 if uid is null then raise exception 'Denied';end if;
 if p_action='invite' then
 perform 1 from public.family_children where id=p_id and profile_id=uid for update;
 if not found then raise exception 'Denied';end if;
 select id into target from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null and deleted_at is null and id<>uid;
 if target is null then return;end if;
 insert into public.child_delegates(child,member) values(p_id,target)
 on conflict(child,member) do update set expires=excluded.expires,id=excluded.id where child_delegates.accepted is null;
 if found then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 values(target,'system','Guardian invitation','监护人邀请','Review the invitation in Family.','请前往家庭页面核对邀请。','/account/family#guardians');
 end if;
 elsif p_action='accept' then
 update public.child_delegates set accepted=now() where id=p_id and member=uid and accepted is null and expires>now()
 and exists(select from auth.users where id=uid and email_confirmed_at is not null and deleted_at is null);
 if not found then raise exception 'Expired';end if;
 elsif p_action='remove' then
 delete from public.child_delegates d using public.family_children c where c.id=d.child and d.id=p_id and uid in (c.profile_id,d.member);
 if not found then raise exception 'Denied';end if;
 else raise exception 'Invalid action';end if;
end $$;
create function public.child_access(k uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.family_children where id=k and profile_id=auth.uid()) or
 exists(select from public.child_delegates where child=k and member=auth.uid() and accepted is not null)
$$;

-- One read model; do not combine balances or infer identity by name.
create function public.learning_history(p_student uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(
 select jsonb_build_object('child',c.display_name,'course',g.title_en,'zh',g.title_zh,'at',o.starts_at,'campus',l.name,
 'mark',case when o.status='cancelled' then 'cancelled' when e.status='confirmed' then coalesce(m.mark,'unmarked') else e.status end,
 'source','online','slot',o.id)
 from public.enrollments e join public.family_children c on c.id=e.child_id and e.family_profile_id=c.profile_id
 join public.occurrences o on o.id=e.occurrence_id join public.locations l on l.id=o.location_id
 join public.programs g on g.id=e.program_id left join public.lesson_attendance m on m.enrollment_id=e.id
 where e.quantity=1 and ((p_student is null and public.child_access(c.id)) or exists(
 select from public.campus_students s join public.campus_people a on a.id=s.person
 where s.id=p_student and a.child=c.id and a.org=e.provider_id and a.recipient=c.profile_id and public.owns_booking_rules(s.org)))
 order by o.starts_at desc))
$$;
create function public.registration_history(p_student uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.learning_history(p_student)||to_jsonb(array(
 select jsonb_build_object('child',s.label,'course',g.title_en||' · '||cl.title_en,'zh',g.title_zh||' · '||cl.title_zh,'at',o.starts_at,'campus',l.name,
 'mark',case when o.status='cancelled' then 'cancelled' else e.mark end,'source','import','slot',o.id,'revision',e.revision,
 'canMark',o.starts_at<=now() and o.status in ('scheduled','completed'))
 from public.campus_students s join public.campus_entries e on e.student=s.id join public.occurrences o on o.id=e.slot
 join public.sessions cl on cl.id=o.session_id join public.programs g on g.id=cl.program_id join public.locations l on l.id=o.location_id
 where s.id=p_student and public.owns_booking_rules(s.org) and public.allowed_campus(s.campus)=s.org order by o.starts_at desc))
$$;

create or replace function public.family_registrations() returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',b.id,'child',c.display_name,'provider',v.name,'code',a.code,
 'class',s.title_en,'zh',s.title_zh,'program',g.title_en,'programZh',g.title_zh,'campus',l.name,'balance',b.credits,
 'held',(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot where e.student=b.id and e.mark='unmarked' and o.status<>'cancelled'),
 'options',array(select jsonb_build_object('slot',o.id,'at',o.starts_at)
 from public.campus_options opt join public.occurrences o on o.id=opt.slot
 where opt.student=b.id and o.location_id=b.campus and o.session_id=b.class_id and o.status='scheduled' and o.starts_at>now()
 and not exists(select from public.campus_entries where student=b.id and slot=o.id) order by o.starts_at),
 'lessons',array(select jsonb_build_object('slot',o.id,'at',o.starts_at,'campus',loc.name,'class',cl.title_en,'zh',cl.title_zh,
 'mark',case when o.status='cancelled' then 'cancelled' else e.mark end,
 'cost',case when o.status<>'cancelled' and (e.mark in ('present','late') or (e.mark='absent' and e.charge_absent)) then 1 else 0 end)
 from public.campus_entries e join public.occurrences o on o.id=e.slot join public.sessions cl on cl.id=o.session_id join public.locations loc on loc.id=o.location_id
 where e.student=b.id order by o.starts_at desc),
 'changes',array(select jsonb_build_object('at',h.created_at,'campus',loc.name,'class',cl.title_en,'zh',cl.title_zh,'kind',h.action,'delta',h.delta)
 from public.campus_log h join public.sessions cl on cl.id=h.class_id join public.locations loc on loc.id=h.campus
 where h.student=b.id and h.action in ('import','renew','join','transfer','assign') order by h.created_at desc))
 from public.campus_people a join public.family_children c on c.id=a.child and public.child_access(c.id)
 join public.campus_students b on b.person=a.id join public.providers v on v.id=a.org
 join public.locations l on l.id=b.campus join public.sessions s on s.id=b.class_id join public.programs g on g.id=s.program_id
 where a.recipient=c.profile_id order by c.display_name,v.name,s.title_en,b.id))
$$;
create or replace function public.enroll_imported(p_student uuid,p_revision text,p_destination uuid,p_class uuid,p_action text,p_units int) returns void
language plpgsql security definer set search_path='' as $$
declare r public.campus_students; dest uuid; result_id uuid;
begin
 select * into strict r from public.campus_students where id=p_student and public.owns_booking_rules(org)
 and public.allowed_campus(campus)=org and public.allowed_campus(p_destination)=org;
 perform 1 from public.session_locations where (location_id=r.campus and session_id=r.class_id) or
 (location_id=p_destination and session_id=p_class) order by location_id,session_id for update;
 select g.id into strict dest from public.sessions s join public.programs g on s.program_id=g.id join public.session_locations sl on sl.session_id=s.id
 where g.provider_id=r.org and s.id=p_class and sl.location_id=p_destination and g.status='published' and s.status='published';
 perform 1 from public.campus_students where id=p_student and campus=r.campus and class_id=r.class_id
 and revision=r.revision and revision::text=p_revision for update;
 if not found then raise exception 'Refresh' using errcode='40001';end if;
 if exists(select from public.campus_students where person=r.person and campus=p_destination and class_id=p_class)
 then raise exception 'Duplicate class' using errcode='23505';end if;
 if p_action='join' and p_units between 0 and 100000 then
 insert into public.campus_students(org,person,code,label,campus,class_id,credits)
 values(r.org,r.person,r.code,r.label,p_destination,p_class,p_units) returning id into result_id;
 update public.campus_students set revision=gen_random_uuid() where id=r.id;
 elsif p_action in ('transfer','retain') and p_units=0 then
 if not exists(select from public.sessions where id=r.class_id and program_id=dest) then raise exception 'Different program' using errcode='P0021';end if;
 if exists(select from public.campus_entries e join public.occurrences o on o.id=e.slot where student=r.id and mark='unmarked' and o.status<>'cancelled' and (p_action='transfer' or o.starts_at<=clock_timestamp()))
 then raise exception 'Pending lessons' using errcode='P0022';end if;
 update public.campus_students set campus=p_destination,class_id=p_class,revision=gen_random_uuid() where id=r.id;
 result_id:=r.id;
 else raise exception 'Invalid request';end if;
 insert into public.campus_log(student,campus,class_id,actor,action,delta) values(result_id,p_destination,p_class,auth.uid(),case when p_action='retain' then 'transfer' else p_action end,p_units);
end $$;

create function public.offer_campus(p_location uuid,p_class uuid,p_data jsonb)
returns int language plpgsql security definer set search_path='' as $$
declare
 provider uuid:=public.allowed_campus(p_location); item public.campus_students; entry public.campus_entries;
 amount int; n int; moment timestamptz; finish timestamptz; lesson uuid; status_value text; change_by int; seat_count int;
begin
 if provider is null then raise exception 'Campus access required' using errcode='42501';end if;
 perform 1 from public.session_locations sl join public.sessions s on s.id=sl.session_id join public.programs g on g.id=s.program_id
 where sl.location_id=p_location and s.id=p_class and g.provider_id=provider
 and ((s.status='published' and g.status='published')) for update of sl;
 if not found then raise exception 'Invalid class' using errcode='42501';end if;
 moment:=(p_data->>'start')::timestamp at time zone 'America/Toronto';
 finish:=moment+make_interval(mins=>(p_data->>'minutes')::int);
 if moment<=now() or finish<=moment or finish>moment+interval '24 hours' or
 to_char(moment at time zone 'America/Toronto','YYYY-MM-DD"T"HH24:MI') is distinct from p_data->>'start'
 or to_char((moment-interval '1 hour') at time zone 'America/Toronto','YYYY-MM-DD"T"HH24:MI')=p_data->>'start'
 then raise exception 'Invalid start';end if;
 if exists(select from public.occurrences where session_id=p_class and location_id=p_location and status<>'cancelled' and starts_at<finish and ends_at>moment)
 then raise exception 'Class overlap' using errcode='23P01';end if;
 perform 1 from public.campus_students where campus=p_location and class_id=p_class order by id for update;
 select count(*) into seat_count from public.campus_students where campus=p_location and class_id=p_class;
 if seat_count=0 then raise exception 'No students';end if;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(p_class,p_location,moment,finish,'America/Toronto') returning id into lesson;
 insert into public.occurrence_inventory(occurrence_id,capacity,reserved_count) values(lesson,seat_count,seat_count);
 insert into public.campus_options(student,slot,charge_absent)
 select id,lesson,coalesce((public.read_booking_rules(provider)->>'charge_absent')::boolean,false) from public.campus_students where campus=p_location and class_id=p_class;
 return seat_count;
end $$;


create function public.reserve_imported(p_student uuid,p_slot uuid,p_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students; kid uuid; absent boolean;
begin
 select s.* into strict r from public.campus_students s join public.campus_people a on a.id=s.person
 where s.id=p_student and public.child_access(a.child) for update of s;
 select child into strict kid from public.campus_people where id=r.person and public.child_access(child) for update;
 perform 1 from public.child_delegates where child=kid and member=auth.uid() for share;
 if not public.child_access(kid) then raise exception 'Denied';end if;
 select opt.charge_absent into strict absent from public.campus_options opt join public.occurrences o on o.id=opt.slot
 join public.sessions cl on cl.id=o.session_id join public.programs g on g.id=cl.program_id
 join public.locations l on l.id=o.location_id join public.providers p on p.id=r.org
 where opt.student=r.id and opt.slot=p_slot and o.starts_at=p_at and o.starts_at>clock_timestamp() and o.status='scheduled'
 and cl.id=r.class_id and l.id=r.campus and cl.status='published' and g.status='published' and p.status='active' and l.status='active' for share of o;
 if r.credits<=(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot
 where e.student=r.id and e.mark='unmarked' and o.status<>'cancelled') then raise exception 'Insufficient' using errcode='P0020';end if;
 insert into public.campus_entries(student,slot,charge_absent,actor) values(r.id,p_slot,absent,auth.uid());
 update public.campus_students set revision=gen_random_uuid() where id=r.id;
 insert into public.campus_log(student,campus,class_id,actor,action,delta,slot) values(r.id,r.campus,r.class_id,auth.uid(),'reserve',0,p_slot);
end $$;

-- Old campus and class stay on the ledger even when a balance moves.
alter table public.campus_log add column correction_note text check(length(correction_note)<=300);
create function public.correct_imported(p_student uuid,p_slot uuid,p_revision uuid,p_mark text,p_note text) returns int
language plpgsql security definer set search_path='' as $$
declare item public.campus_students; entry public.campus_entries; lesson public.occurrences; change_by int;
begin
 select * into strict item from public.campus_students where id=p_student and public.owns_booking_rules(org)
 and public.allowed_campus(campus)=org for update;
 select * into strict lesson from public.occurrences where id=p_slot and starts_at<=now() and status in ('scheduled','completed') for share;
 select * into strict entry from public.campus_entries where student=item.id and slot=p_slot and revision=p_revision for update;
 if p_mark not in ('present','late','absent','unmarked') or p_mark is null or coalesce(length(trim(p_note)),0) not between 1 and 300 then raise exception 'Invalid correction';end if;
 if entry.mark=p_mark then return 0;end if;
 change_by:=(entry.mark in ('present','late') or (entry.mark='absent' and entry.charge_absent))::int-
 (p_mark in ('present','late') or (p_mark='absent' and entry.charge_absent))::int;
 update public.campus_entries set mark=p_mark,revision=gen_random_uuid(),actor=auth.uid() where student=item.id and slot=p_slot;
 if item.credits+change_by<(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot
 where e.student=item.id and e.mark='unmarked' and o.status<>'cancelled') then raise exception 'Insufficient credits' using errcode='P0020';end if;
 update public.campus_students set credits=credits+change_by,revision=gen_random_uuid() where id=item.id;
 insert into public.campus_log(student,campus,class_id,actor,action,delta,slot,correction_note)
 values(item.id,lesson.location_id,lesson.session_id,auth.uid(),p_mark,change_by,p_slot,trim(p_note));
 return change_by;
end $$;

-- Serialize both booking paths on the verified child.
create function public.check_shared_time() returns trigger language plpgsql security definer set search_path='' as $$
declare kid uuid; moment timestamptz; finish timestamptz; slot_id uuid;
begin
 if tg_table_name='enrollments' then
 if new.child_id is null or new.status not in ('confirmed','pending_payment') then return new;end if;
 kid:=new.child_id;slot_id:=new.occurrence_id;
 else
 select a.child into kid from public.campus_students s join public.campus_people a on s.person=a.id where s.id=new.student for update of a;
 if kid is null then return new;end if;
 slot_id:=new.slot;
 end if;
 perform 1 from public.family_children where id=kid for update;
 select starts_at,ends_at into moment,finish from public.occurrences where id=slot_id;
 if tg_table_name='campus_entries' and exists(select from public.enrollments e join public.occurrences o on o.id=e.occurrence_id
 where e.child_id=kid and e.status in ('confirmed','pending_payment') and o.status<>'cancelled' and o.starts_at<finish and o.ends_at>moment)
 or exists(select from public.campus_people a join public.campus_students s on s.person=a.id join public.campus_entries e on e.student=s.id
 join public.occurrences o on o.id=e.slot where a.child=kid and o.status<>'cancelled' and o.starts_at<finish and o.ends_at>moment)
 then raise exception 'Student overlap' using errcode='23P01';end if;
 return new;
end $$;
create trigger shared_booking before insert or update of occurrence_id,child_id,status on public.enrollments for each row execute function public.check_shared_time();
create trigger shared_entry before insert on public.campus_entries for each row execute function public.check_shared_time();
create index campus_child_link on public.campus_people(child) where child is not null;
create index campus_options_slot on public.campus_options(slot);

revoke all on function public.child_access(uuid),public.check_shared_time(),public.manage_guardian(uuid,text,text),public.guardians(),public.learning_history(uuid),public.registration_history(uuid),public.reserve_imported(uuid,uuid,timestamptz),public.correct_imported(uuid,uuid,uuid,text,text),public.offer_campus(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.manage_guardian(uuid,text,text),public.guardians(),public.learning_history(uuid),public.registration_history(uuid),public.reserve_imported(uuid,uuid,timestamptz),public.correct_imported(uuid,uuid,uuid,text,text),public.offer_campus(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
