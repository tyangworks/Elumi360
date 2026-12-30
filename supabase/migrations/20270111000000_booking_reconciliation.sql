-- Inventory stays reserved to the imported class, never exposed as public seats.
create table public.campus_queue(
 student uuid references public.campus_students,slot uuid references public.occurrences,
 queued_at timestamptz not null default clock_timestamp(), requested_by uuid references public.profiles on delete set null,
 child uuid references public.family_children on delete set null, starts timestamptz not null,primary key(student,slot)
);
create index campus_fifo on public.campus_queue(slot,queued_at,student);
create table public.campus_releases(
 revision uuid primary key,student uuid not null references public.campus_students,slot uuid not null references public.occurrences,
 original jsonb not null,reason text not null, online_id uuid references public.enrollments on delete set null,
 actor uuid references public.profiles on delete set null, released_at timestamptz not null default now()
);
create index campus_release_audit on public.campus_releases(student,slot);
alter table public.campus_releases enable row level security;
alter table public.campus_queue enable row level security;
revoke all on public.campus_queue,public.campus_releases from public,anon,authenticated;
alter table public.campus_entries add column cancel_policy jsonb;
create function public.capture_campus_policy() returns trigger language plpgsql security definer set search_path='' as $$
begin
 select public.read_booking_rules(org) into new.cancel_policy from public.campus_students where id=new.student;
 return new;
end $$;
create trigger capture_campus_policy before insert on public.campus_entries for each row execute function public.capture_campus_policy();
create function public.campus_cutoff(org_id uuid,policy jsonb,starts timestamptz) returns boolean language sql stable set search_path='' as $$
 select coalesce((r->>'allow_cancel')::boolean,true) and starts>statement_timestamp()+make_interval(hours=>coalesce((r->>'cancel_hours')::int,0))
 from (select coalesce(policy,public.read_booking_rules(org_id)) r) rules
$$;
create or replace function public.offer_campus(p_location uuid,p_class uuid,p_data jsonb)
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
 if nullif(p_data->>'capacity','') is not null then
 seat_count:=(p_data->>'capacity')::int;
 if seat_count<1 or seat_count>(select count(*) from public.campus_students where campus=p_location and class_id=p_class) then raise exception 'Invalid capacity'; end if;
 end if;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(p_class,p_location,moment,finish,'America/Toronto') returning id into lesson;
 insert into public.occurrence_inventory(occurrence_id,capacity,reserved_count) values(lesson,seat_count,seat_count);
 insert into public.campus_options(student,slot,charge_absent)
 select id,lesson,coalesce((public.read_booking_rules(provider)->>'charge_absent')::boolean,false) from public.campus_students where campus=p_location and class_id=p_class;
 return seat_count;
end $$;

create function public.campus_space(lesson uuid) returns int language sql stable set search_path='' as $$
 select i.reserved_count-(select count(*) from public.campus_entries e where e.slot=lesson)::int
 from public.occurrence_inventory i where i.occurrence_id=lesson and exists(select from public.campus_options where slot=lesson)
$$;
create function public.campus_event(sid uuid,lesson uuid,kind text) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into public.campus_log(student,campus,class_id,actor,action,delta,slot)
 select sid,location_id,session_id,auth.uid(),kind,0,id from public.occurrences where id=lesson;
 update public.campus_students set revision=gen_random_uuid() where id=sid;
 if kind in ('promoted','skipped','cancel','merge','swap') then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select distinct u.uid,'system','Booking update','预约变动',
 case kind when 'promoted' then 'A waitlist seat is confirmed.' when 'skipped' then 'Waitlist seat unavailable. Review credits and schedule.' else 'Review your updated reservations.' end,
 case kind when 'promoted' then '候补已转正，请查看上课时间。' when 'skipped' then '未能递补，请核对课时余额及时间。' else '预约已变动，请核对课表。' end,'/account/family#claims'
 from public.campus_students s join public.campus_people a on a.id=s.person join public.family_children c on c.id=a.child and c.profile_id=a.recipient
 cross join lateral (select c.profile_id uid union all select member from public.child_delegates where child=c.id and accepted is not null) u where s.id=sid;
 end if;
end $$;
-- All booking writers lock the occurrence and recheck occupancy.
create function public.take_campus_seat(sid uuid,lesson uuid,starts timestamptz,kind text) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students; absent boolean;
begin
 select * into strict r from public.campus_students where id=sid for update;
 select coalesce(opt.charge_absent,(public.read_booking_rules(r.org)->>'charge_absent')::boolean,false) into strict absent
 from public.occurrences o join public.sessions cl on cl.id=o.session_id join public.programs g on g.id=cl.program_id
 join public.locations l on l.id=o.location_id join public.providers p on p.id=r.org
 left join public.campus_options opt on opt.slot=o.id and opt.student=sid
 where o.id=lesson and o.starts_at=starts and o.starts_at>clock_timestamp() and o.status='scheduled'
 and cl.id=r.class_id and l.id=r.campus and cl.status='published' and g.status='published' and p.status='active' and l.status='active'
 and (opt.student is not null or kind='swap') for update of o;
 if coalesce(public.campus_space(lesson),0)<=0 then raise exception 'No seat' using errcode='P0031';end if;
 if r.credits<=(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot
 where e.student=r.id and e.mark='unmarked' and o.status<>'cancelled') then raise exception 'Insufficient' using errcode='P0020';end if;
 insert into public.campus_options(student,slot,charge_absent) values(sid,lesson,absent) on conflict do nothing;
 insert into public.campus_entries(student,slot,charge_absent,actor) values(sid,lesson,absent,auth.uid());
 delete from public.campus_queue where student=sid and slot=lesson;
 perform public.campus_event(sid,lesson,kind);
end $$;

create function public.fill_campus_seat(lesson uuid) returns void language plpgsql security definer set search_path='' as $$
declare w public.campus_queue;
begin
 perform 1 from public.occurrences where id=lesson and status='scheduled' and starts_at>now() for update;
 if not found then return;end if;
 for w in select * from public.campus_queue where slot=lesson order by queued_at,student for update loop
 exit when coalesce(public.campus_space(lesson),0)<1;
 delete from public.campus_queue where slot=lesson and student=w.student;
 if not exists(select from public.campus_students s join public.campus_people a on s.person=a.id
 join public.family_children c on c.id=a.child where s.id=w.student and a.child=w.child and
 (c.profile_id=w.requested_by or exists(select from public.child_delegates where child=c.id and member=w.requested_by and accepted is not null))
 for update of a,s) then continue;end if;
 begin
 perform public.take_campus_seat(w.student,lesson,w.starts,'promoted');
 exception when no_data_found or exclusion_violation or sqlstate 'P0020' then
 perform public.campus_event(w.student,lesson,'skipped');
 end;
 end loop;
end $$;

create function public.release_campus_seat(sid uuid,choice jsonb,kind text) returns void language plpgsql security definer set search_path='' as $$
declare item public.campus_entries; o public.occurrences; r public.campus_students; web uuid;
begin
 select * into strict r from public.campus_students where id=sid for update;
 select * into strict o from public.occurrences where id=(choice->>'slot')::uuid and starts_at=(choice->>'at')::timestamptz
 and status='scheduled' and starts_at>clock_timestamp() for update;
 select * into strict item from public.campus_entries where slot=o.id and student=sid and mark='unmarked' and revision=(choice->>'version')::uuid for update;
 if not public.campus_cutoff(r.org,item.cancel_policy,o.starts_at) then raise exception 'Cancellation window closed' using errcode='P0025';end if;
 if kind='merge' then
 select e.id into strict web from public.enrollments e join public.occurrences x on x.id=e.occurrence_id
 join public.campus_people a on a.child=e.child_id and a.recipient=e.family_profile_id
 where a.id=r.person and e.provider_id=r.org and e.status='confirmed' and e.quantity=1 and e.subtotal_cents=0
 and x.session_id=o.session_id and x.location_id=o.location_id and x.starts_at=o.starts_at and x.ends_at=o.ends_at
 and x.status='scheduled' and e.id=(choice->>'online')::uuid and not exists(select from public.lesson_attendance where enrollment_id=e.id and mark<>'unmarked') for update of e,x,a;
 end if;
 insert into public.campus_releases(revision,student,slot,original,reason,online_id,actor)
 values(item.revision,sid,o.id,to_jsonb(item),kind,web,auth.uid());
 delete from public.campus_entries where student=sid and slot=o.id;
 perform public.campus_event(sid,o.id,kind);
 perform public.fill_campus_seat(o.id);
end $$;

create function public.manage_campus_booking(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students;kid uuid;act text:=p_data->>'action';lesson uuid:=(p_data->>'slot')::uuid;
 moment timestamptz:=(p_data->>'at')::timestamptz;sel jsonb;dest uuid;grp uuid;
begin
 if auth.uid() is null then raise exception 'Denied';end if;
 select * into strict r from public.campus_students where id=p_student for update;
 if act in ('move','merge') then
 if public.owns_booking_rules(r.org) is not true or public.allowed_campus(r.campus) is distinct from r.org then raise exception 'Denied';end if;
 if act='merge' then perform public.release_campus_seat(r.id,p_data,'merge');return;end if;
 dest:=(p_data->>'destination')::uuid;grp:=(p_data->>'group')::uuid;
 if r.revision::text is distinct from p_data->>'revision' or jsonb_typeof(p_data->'plan') is distinct from 'array' then raise exception 'Refresh';end if;
 -- Use the existing transfer authorization and checks. Roll back everything on any rejected choice.
 perform public.enroll_imported(r.id,r.revision::text,dest,grp,'retain',0);
 for sel in select value from jsonb_array_elements(p_data->'plan') loop
 if sel->>'mode'='cancel' then perform public.release_campus_seat(r.id,sel,'cancel');
 elsif sel->>'mode'='swap' then perform public.release_campus_seat(r.id,sel,'swap');
 else raise exception 'Invalid choice';end if;
 end loop;
 for sel in select value from jsonb_array_elements(p_data->'plan') where value->>'mode'='swap' loop
 perform public.take_campus_seat(r.id,(sel->>'target')::uuid,(sel->>'time')::timestamptz,'swap');
 end loop;
 return;
 end if;
 select child into strict kid from public.campus_people where id=r.person and public.child_access(child) for update;
 perform 1 from public.child_delegates where child=kid and member=auth.uid() for share;
 if not public.child_access(kid) then raise exception 'Denied';end if;
 if act='leave' then
 delete from public.campus_queue where student=r.id and slot=lesson and child=kid;
 if not found then raise exception 'Refresh';end if;
 perform public.campus_event(r.id,lesson,'leave');return;
 end if;
 if act in ('cancel','reschedule') then
 if not exists(select from public.campus_options where slot=lesson and student=r.id) then raise exception 'Fixed class';end if;
 perform public.release_campus_seat(r.id,p_data,case when act='cancel' then 'cancel' else 'swap' end);
 if act='reschedule' then
 perform public.take_campus_seat(r.id,(p_data->>'target')::uuid,(p_data->>'time')::timestamptz,'reserve');
 end if;
 elsif act='book' then perform public.take_campus_seat(r.id,lesson,moment,'reserve');
 elsif act='wait' then
 perform 1 from public.campus_options opt join public.occurrences o on o.id=opt.slot
 where opt.student=r.id and opt.slot=lesson and o.session_id=r.class_id and o.location_id=r.campus and o.starts_at=moment
 and o.status='scheduled' and o.starts_at>clock_timestamp() for update of o;
 if not found or public.campus_space(lesson)>0 or exists(select from public.campus_entries where student=r.id and slot=lesson) then raise exception 'Refresh';end if;
 insert into public.campus_queue(student,slot,requested_by,child,starts) values(r.id,lesson,auth.uid(),kid,moment);
 perform public.campus_event(r.id,lesson,'wait');
 else raise exception 'Invalid action';end if;
end $$;

create or replace function public.reserve_imported(p_student uuid,p_slot uuid,p_at timestamptz) returns void language sql security definer set search_path='' as $$
 select public.manage_campus_booking(p_student,jsonb_build_object('action','book','slot',p_slot,'at',p_at))
$$;
create function public.clear_campus_queue() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='campus_people' then
 delete from public.campus_queue q using public.campus_students s where s.id=q.student and s.person=new.id;
 else delete from public.campus_queue where student=new.id;end if;
 return new;
end $$;
create trigger clear_moved_queue after update of campus,class_id on public.campus_students for each row execute function public.clear_campus_queue();
create trigger clear_unlinked_queue after update of child on public.campus_people for each row when(old.child is distinct from new.child) execute function public.clear_campus_queue();

-- A single reconciled view; no fungibility between purchased packs and imported credits.
create function public.campus_statement(p_student uuid,p_owner boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.campus_students; kid uuid; prog uuid; total int;
begin
 select * into strict r from public.campus_students where id=p_student;
 select child into kid from public.campus_people where id=r.person;
 if p_owner is true then
 if public.owns_booking_rules(r.org) is not true or public.allowed_campus(r.campus) is distinct from r.org then raise exception 'Denied';end if;
 elsif p_owner is null or not public.child_access(kid) then raise exception 'Denied';end if;
 select program_id into prog from public.sessions where id=r.class_id;
 select coalesce(sum(delta),0) into total from public.campus_log where student=r.id;
 return jsonb_build_object('revision',r.revision,'balance',r.credits,'total',total,
 'held',(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot where student=r.id and mark='unmarked' and o.status<>'cancelled'),
 'pack',(select jsonb_build_object('units',b.units,'used',u.used,'held',u.booked) from public.course_packs b cross join lateral public.course_usage(kid,prog) u where child_id=kid and program_id=prog),
 'entries',array(select jsonb_build_object('slot',o.id,'version',e.revision,'at',o.starts_at,'label',l.name||' · '||cl.title_en,
 'can',public.campus_cutoff(r.org,e.cancel_policy,o.starts_at) and (p_owner or exists(select from public.campus_options opt where opt.student=e.student and opt.slot=o.id)),
 'duplicate',(select jsonb_build_object('id',w.id,'can',w.subtotal_cents=0 and not exists(select from public.lesson_attendance where enrollment_id=w.id and mark<>'unmarked'))
 from public.enrollments w join public.occurrences x on x.id=w.occurrence_id where w.child_id=kid and w.provider_id=r.org and w.quantity=1 and w.status='confirmed'
 and x.status='scheduled' and x.session_id=o.session_id and x.location_id=o.location_id and x.starts_at=o.starts_at and x.ends_at=o.ends_at limit 1))
 from public.campus_entries e join public.occurrences o on o.id=e.slot join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 where student=r.id and mark='unmarked' and o.status='scheduled' and o.starts_at>now() order by o.starts_at),
 'options',array(select jsonb_build_object('slot',o.id,'at',o.starts_at,'label',l.name||' · '||cl.title_en,'key',l.id||'/'||cl.id,
 'free',public.campus_space(o.id),'position',(select count(*) from public.campus_queue q where q.slot=o.id and (q.queued_at,q.student)<=(w.queued_at,w.student)))
 from public.occurrences o join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 left join public.campus_queue w on w.slot=o.id and w.student=r.id
 where cl.program_id=prog and l.provider_id=r.org and o.status='scheduled' and o.starts_at>now() and cl.status='published' and l.status='active'
 and exists(select from public.campus_options opt where opt.slot=o.id and (p_owner or (opt.student=r.id and o.session_id=r.class_id and o.location_id=r.campus)))
 and not exists(select from public.campus_entries e where e.student=r.id and e.slot=o.id) order by o.starts_at),
 'ledger',array(select jsonb_build_object('at',z.moment,'source',z.src,'action',z.kind,'delta',z.units,'label',z.label)
 from (
 select h.created_at moment,'import' src,h.action kind,h.delta units,l.name||' · '||cl.title_en label
 from public.campus_log h join public.locations l on l.id=h.campus join public.sessions cl on cl.id=h.class_id where h.student=r.id
 union all
 select o.starts_at,'online',case when o.status='cancelled' then 'cancelled' when en.status='confirmed' then coalesce(m.mark,'confirmed') else en.status end,
 case when exists(select from public.course_packs where child_id=kid and program_id=prog)
 and (m.mark in ('late','present') or (m.mark='absent' and (en.booking_rules->>'charge_absent')::boolean)) then -1 else 0 end,
 coalesce(l.name,'—')||' · '||cl.title_en from public.enrollments en join public.occurrences o on o.id=en.occurrence_id
 join public.sessions cl on cl.id=o.session_id left join public.locations l on l.id=o.location_id left join public.lesson_attendance m on m.enrollment_id=en.id
 where en.child_id=kid and en.provider_id=r.org and en.program_id=prog and en.quantity=1
 ) z order by z.moment desc));
end $$;
revoke all on function public.campus_statement(uuid,boolean),public.manage_campus_booking(uuid,jsonb),public.clear_campus_queue(),
 public.capture_campus_policy(),public.campus_cutoff(uuid,jsonb,timestamptz),public.campus_space(uuid),public.campus_event(uuid,uuid,text),
 public.take_campus_seat(uuid,uuid,timestamptz,text),public.fill_campus_seat(uuid),public.release_campus_seat(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.campus_statement(uuid,boolean),public.manage_campus_booking(uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
