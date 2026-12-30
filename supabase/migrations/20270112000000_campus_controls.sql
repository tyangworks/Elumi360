-- Reconciliation, reversible identity grouping and timetable changes. No public table access.
create table public.credit_reviews(
 id uuid primary key default gen_random_uuid(), student uuid not null references public.campus_students,
 campus uuid not null references public.locations, revision uuid not null, before_units int not null, ledger int not null, delta int not null,
 reason text not null check(length(btrim(reason)) between 1 and 300),
 requested uuid references public.profiles on delete set null, created_at timestamptz default now(),
 decision text not null default 'pending' check(decision in ('pending','accepted','rejected','withdrawn','stale')),
 reviewer uuid references public.profiles on delete set null, decided_at timestamptz,
 check(requested is distinct from reviewer or decision<>'accepted')
);
create unique index review_pending on public.credit_reviews(student) where decision='pending';
create index review_history on public.credit_reviews(student,created_at);
create table public.identity_links(
 id uuid primary key default gen_random_uuid(), main uuid not null references public.campus_people,
 secondary uuid not null references public.campus_people, registrations uuid[] not null,
 reason text not null check(length(btrim(reason)) between 1 and 300),
 operator uuid references public.profiles on delete set null, created_at timestamptz default now(),
 reversed_at timestamptz, reversed_by uuid references public.profiles on delete set null, check(main<>secondary)
);
create unique index identity_link_source on public.identity_links(secondary) where reversed_at is null;
create index identity_link_main on public.identity_links(main) where reversed_at is null;
create table public.campus_closures(
 original uuid primary key references public.occurrences, replacement uuid unique references public.occurrences,
 reason text not null check(length(btrim(reason)) between 1 and 240), operator uuid references public.profiles on delete set null,
 created_at timestamptz default now()
);
alter table public.credit_reviews enable row level security;
alter table public.identity_links enable row level security;
alter table public.campus_closures enable row level security;
revoke all on public.credit_reviews,public.identity_links,public.campus_closures from public,anon,authenticated;

create function public.is_campus_owner(org_id uuid,who uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from public.provider_memberships where provider_id=org_id and profile_id=who and role='owner' and status='active')
$$;
create function public.current_campus_lead(site uuid,who uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from public.locations l join public.provider_invitations i on i.provider_id=l.provider_id and i.teacher_location_id=l.id
 join public.campus_leads a on a.invitation_id=i.id where l.id=site and i.accepted_by_profile_id=who and i.status='accepted')
$$;
create function public.campus_review(p_student uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.campus_students; boss boolean;
begin
 select * into strict r from public.campus_students where id=p_student and public.allowed_campus(campus)=org;
 boss:=public.owns_booking_rules(r.org);
 return jsonb_build_object('version',r.revision,'balance',r.credits,
 'ledger',(select coalesce(sum(delta),0) from public.campus_log where student=r.id),
 'requests',array(select jsonb_build_object('id',x.id,'state',case when decision='pending' and x.revision<>r.revision then 'stale' else decision end,
 'reason',x.reason,'delta',x.delta,'before',x.before_units,'at',x.created_at,'mine',x.requested=auth.uid(),
 'mayApprove',x.requested<>auth.uid() and (boss or public.is_campus_owner(r.org,x.requested)))
 from public.credit_reviews x where x.student=r.id and x.campus=r.campus order by x.created_at desc limit 20),
 'matches',case when boss then array(select jsonb_build_object('person',s.person,'code',s.code,'label',min(s.label),'classes',count(*),
 'linked',a.child is not null or a.expires>now(),'version',a.version,'credits',sum(s.credits))
 from public.campus_students s join public.campus_people a on a.id=s.person
 where s.org=r.org and s.person<>r.person and lower(btrim(s.label))=lower(btrim(r.label))
 group by s.person,s.code,a.id order by s.code limit 30) else array[]::jsonb[] end,
 'links',case when boss then array(select jsonb_build_object('id',x.id,'code',a.code,'count',cardinality(x.registrations))
 from public.identity_links x join public.campus_people a on a.id=x.secondary where x.main=r.person and x.reversed_at is null) else array[]::jsonb[] end);
end $$;
create function public.decide_credits(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students; x public.credit_reviews; total int; n int; held int; act text:=p_data->>'action'; actor uuid:=auth.uid();
begin
 select * into strict r from public.campus_students where id=p_student and public.allowed_campus(campus)=org for update;
 select coalesce(sum(delta),0) into total from public.campus_log where student=r.id;
 select count(*) into held from public.campus_entries e join public.occurrences o on o.id=e.slot
 where e.student=r.id and e.mark='unmarked' and o.status<>'cancelled';
 if act='request' then
 if p_data->>'version' is distinct from r.revision::text then raise exception 'Stale' using errcode='40001';end if;
 n:=(p_data->>'delta')::int;
 if n=0 or (total<>r.credits and r.credits+n<>total) or r.credits+n not between held and 1000000 then raise exception 'Invalid adjustment' using errcode='P0020';end if;
 update public.credit_reviews set decision='stale',decided_at=now() where student=r.id and decision='pending' and revision<>r.revision;
 insert into public.credit_reviews(student,campus,revision,before_units,ledger,delta,reason,requested)
 values(r.id,r.campus,r.revision,r.credits,total,n,btrim(p_data->>'reason'),actor);
 return;
 end if;
 select * into strict x from public.credit_reviews where id=(p_data->>'id')::uuid and student=r.id and campus=r.campus and decision='pending' for update;
 if act='withdrawn' and x.requested=actor then
 update public.credit_reviews set decision=act,decided_at=now() where id=x.id;return;end if;
 if actor=x.requested or x.requested is null or act not in ('accepted','rejected') or
 not ((public.owns_booking_rules(r.org) and public.current_campus_lead(r.campus,x.requested)) or
 (public.is_campus_owner(r.org,x.requested) and public.current_campus_lead(r.campus,actor))) then raise exception 'Second reviewer required' using errcode='42501';end if;
 if act='accepted' then
 if x.revision<>r.revision or total<>x.ledger or r.credits<>x.before_units then raise exception 'Stale' using errcode='40001';end if;
 if r.credits+x.delta<held then raise exception 'Held credits' using errcode='P0020';end if;
 update public.campus_students set credits=credits+x.delta,revision=gen_random_uuid() where id=r.id;
 insert into public.campus_log(student,campus,class_id,actor,action,delta,correction_note)
 values(r.id,r.campus,r.class_id,actor,case when total=r.credits then 'adjust' else 'reconcile' end,
 case when total=r.credits then x.delta else 0 end,x.reason);
 end if;
 update public.credit_reviews set decision=act,reviewer=actor,decided_at=now() where id=x.id;
end $$;
create index campus_match_label on public.campus_students(org,lower(btrim(label)));
create function public.group_identity(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students; a public.campus_people; link public.identity_links; src uuid; ids uuid[]; undo boolean:=p_data->>'action'='undo';
begin
 select * into strict r from public.campus_students where id=p_student and public.allowed_campus(campus)=org and public.owns_booking_rules(org);
 if undo then
 select * into strict link from public.identity_links where id=(p_data->>'id')::uuid and main=r.person and reversed_at is null for update;
 src:=link.secondary;ids:=link.registrations;
 elsif p_data->>'action'='combine' then src:=(p_data->>'person')::uuid;
 else raise exception 'Bad action';end if;
 if src=r.person then raise exception 'Same person';end if;
 perform 1 from public.campus_students where person in (r.person,src) order by id for update;
 perform 1 from public.campus_people where org=r.org and id in (r.person,src) order by id for update;
 if not exists(select from public.campus_students where id=r.id and person=r.person and revision::text=p_data->>'version') then raise exception 'Stale' using errcode='40001';end if;
 select * into strict a from public.campus_people where id=src and org=r.org and child is null and coalesce(expires<=now(),true);
 if undo then
 if (select count(*) from public.campus_students where id=any(ids) and person=r.person)<>cardinality(ids) then raise exception 'Changed';end if;
 update public.identity_links set reversed_at=now(),reversed_by=auth.uid() where id=link.id;
 else
 if a.version::text is distinct from p_data->>'sourceVersion' or exists(select from public.identity_links where reversed_at is null and (main=src or secondary in (r.person,src)))
 then raise exception 'Linked identity';end if;
 select array_agg(id) into ids from public.campus_students where person=src;
 if ids is null or exists(select from public.campus_students where person=src and lower(trim(label))<>lower(trim(r.label))) then raise exception 'Review identity';end if;
 if exists(select from public.campus_students s join public.campus_entries e on e.student=s.id join public.occurrences o on o.id=e.slot
 where s.person=src and o.status<>'cancelled' and (
 exists(select from public.campus_students m join public.campus_entries b on b.student=m.id join public.occurrences x on x.id=b.slot
 where m.person=r.person and x.status<>'cancelled' and x.starts_at<o.ends_at and o.starts_at<x.ends_at)
 or exists(select from public.campus_people p join public.enrollments w on w.child_id=p.child join public.occurrences x on x.id=w.occurrence_id
 where p.id=r.person and w.status in ('confirmed','pending_payment') and x.status<>'cancelled' and x.starts_at<o.ends_at and o.starts_at<x.ends_at)))
 then raise exception 'Overlap' using errcode='23P01';end if;
 insert into public.identity_links(main,secondary,registrations,reason,operator) values(r.person,src,ids,btrim(p_data->>'reason'),auth.uid());
 end if;
 if exists(select from public.campus_queue where student=any(ids)) or exists(select from public.credit_reviews where student=any(ids) and decision='pending')
 then raise exception 'Resolve queue or review first' using errcode='P0032';end if;
 update public.campus_students set person=case when undo then src else r.person end,code=case when undo then a.code else r.code end,revision=gen_random_uuid() where id=any(ids);
 update public.campus_students set revision=gen_random_uuid() where id=r.id;
 update public.campus_people set version=gen_random_uuid() where id in (r.person,src);
 insert into public.campus_log(student,campus,class_id,actor,action,delta)
 select id,campus,class_id,auth.uid(),case when undo then 'ungroup' else 'group' end,0 from public.campus_students where id=any(ids);
end $$;

-- Prevent a pre-merge invitation from being issued to a dormant identity.
create function public.protect_secondary() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.child is not null or new.expires>now()) and exists(select from public.identity_links where secondary=new.id and reversed_at is null)
 then raise exception 'Dormant identity';end if;
 return new;
end $$;
create trigger protect_secondary before update on public.campus_people for each row execute function public.protect_secondary();
alter table public.campus_queue add column deadline timestamptz;
create index queue_expiry on public.campus_queue(deadline) where deadline is not null;
alter table public.campus_options add column grace integer not null default 0 check(grace between 0 and 10080);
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
 insert into public.campus_options(student,slot,grace,charge_absent)
 select id,lesson,coalesce(nullif(p_data->>'grace','')::int,0),coalesce((public.read_booking_rules(provider)->>'charge_absent')::boolean,false) from public.campus_students where campus=p_location and class_id=p_class;
 return seat_count;
end $$;


create or replace function public.campus_space(lesson uuid) returns int language sql stable set search_path='' as $$
 select i.reserved_count-(select count(*) from public.campus_entries e where e.slot=lesson)::int
 -(select count(*) from public.campus_queue q where q.slot=lesson and q.deadline is not null)::int
 from public.occurrence_inventory i where i.occurrence_id=lesson and exists(select from public.campus_options where slot=lesson)
$$;
create or replace function public.fill_campus_seat(lesson uuid) returns void language plpgsql security definer set search_path='' as $$
declare w public.campus_queue; mins int;
begin
 perform 1 from public.occurrences where id=lesson and status='scheduled' and starts_at>now() for update;
 if not found then return;end if;
 select max(grace) into mins from public.campus_options where slot=lesson;
 for w in select * from public.campus_queue where slot=lesson and deadline is null order by queued_at,student for update loop
 exit when coalesce(public.campus_space(lesson),0)<1;
 delete from public.campus_queue where slot=lesson and student=w.student;
 if not exists(select from public.campus_students s join public.campus_people a on s.person=a.id
 join public.family_children c on c.id=a.child where s.id=w.student and a.child=w.child and
 (c.profile_id=w.requested_by or exists(select from public.child_delegates where child=c.id and member=w.requested_by and accepted is not null))
 for update of a,s) then continue;end if;
 if mins>0 and w.starts>clock_timestamp() then
 insert into public.campus_queue(student,slot,queued_at,requested_by,child,starts,deadline)
 values(w.student,w.slot,w.queued_at,w.requested_by,w.child,w.starts,least(w.starts,clock_timestamp()+make_interval(mins=>mins)));
 perform public.campus_event(w.student,lesson,'grace');
 continue;
 end if;
 begin
 perform public.take_campus_seat(w.student,lesson,w.starts,'promoted');
 exception when no_data_found or exclusion_violation or sqlstate 'P0020' then
 perform public.campus_event(w.student,lesson,'skipped');
 end;
 end loop;
end $$;


create or replace function public.manage_campus_booking(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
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
 if act='confirm' then
 perform 1 from public.occurrences where id=lesson for update;
 delete from public.campus_queue where student=r.id and slot=lesson and child=kid and starts=moment and deadline>clock_timestamp();
 if not found then raise exception 'Expired offer' using errcode='P0033';end if;
 perform public.take_campus_seat(r.id,lesson,moment,'promoted');return;
 end if;
 if act='leave' then
 perform 1 from public.occurrences where id=lesson for update;
 delete from public.campus_queue where student=r.id and slot=lesson and child=kid;
 if not found then raise exception 'Refresh';end if;
 perform public.campus_event(r.id,lesson,'leave');perform public.fill_campus_seat(lesson);return;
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


create or replace function public.campus_statement(p_student uuid,p_owner boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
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
 'deadline',w.deadline,'free',public.campus_space(o.id),'position',(select count(*) from public.campus_queue q where q.slot=o.id and (q.queued_at,q.student)<=(w.queued_at,w.student)))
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

create function public.sweep_campus_offers() returns void language plpgsql security definer set search_path='' as $$
declare lesson uuid; sid uuid;
begin
 for lesson in select distinct slot from public.campus_queue where deadline<=clock_timestamp() or
 (deadline is null and public.campus_space(slot)>0 and starts>now()) order by slot loop
 perform 1 from public.occurrences where id=lesson for update skip locked;
 if not found then continue;end if;
 for sid in delete from public.campus_queue where slot=lesson and deadline<=clock_timestamp() returning student loop
 perform public.campus_event(sid,lesson,'expired');
 end loop;
 perform public.fill_campus_seat(lesson);
 end loop;
end $$;
select cron.schedule('elumi-campus-offers','* * * * *','select public.sweep_campus_offers()');
create function public.learning_notice(sid uuid,en text,zh text) returns void language sql security definer set search_path='' as $$
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select distinct u.uid,'system','Class update','班级动态',left(en,1000),left(zh,1000),'/account/family#claims'
 from public.campus_students s join public.campus_people a on a.id=s.person join public.family_children c on c.id=a.child and c.profile_id=a.recipient
 cross join lateral (select c.profile_id uid union all select member from public.child_delegates where child=c.id and accepted is not null) u where s.id=sid
$$;
create function public.control_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.action='grace' then perform public.learning_notice(new.student,'A seat is held. Confirm before the deadline in Family.','候补名额已保留，请在家庭页查看时限并确认。');
 elsif new.action='expired' then perform public.learning_notice(new.student,'Your waitlist offer expired.','候补确认已超时，名额已释放。');
 else perform public.learning_notice(new.student,'Credit review completed. Check your balance.','课时复核已完成，请核对余额。');end if;
 return new;
end $$;
create trigger control_notice after insert on public.campus_log for each row when(new.action in ('grace','expired','adjust','reconcile')) execute function public.control_notice();
create function public.closure_choices(p_site uuid,p_class uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',o.id,'at',o.starts_at,'version',o.updated_at,'count',(select count(*) from public.campus_entries where slot=o.id))
 from public.occurrences o where o.session_id=p_class and o.location_id=p_site and o.starts_at>now() and o.status='scheduled'
 and public.owns_booking_rules(public.allowed_campus(p_site))
 and (exists(select from public.campus_entries where slot=o.id) or exists(select from public.campus_options where slot=o.id))
 and not exists(select from public.enrollments where occurrence_id=o.id) order by o.starts_at))
$$;
create function public.close_and_replace(p_site uuid,p_class uuid,p_data jsonb) returns int language plpgsql security definer set search_path='' as $$
declare org_id uuid:=public.allowed_campus(p_site); days int:=(p_data->>'days')::int; note text:=btrim(p_data->>'reason');
 o public.occurrences; opt jsonb; at_local timestamp; moment timestamptz; finish timestamptz; fresh uuid; n int:=0; sid uuid; dates text;
begin
 if org_id is null or not public.owns_booking_rules(org_id) or coalesce(days,0) not between 1 and 365 or coalesce(length(note),0) not between 1 and 240
 or coalesce(jsonb_array_length(p_data->'slots'),0) not between 1 and 100 then raise exception 'Invalid closure';end if;
 perform 1 from public.session_locations sl join public.sessions cl on cl.id=sl.session_id join public.programs g on g.id=cl.program_id
 where g.provider_id=org_id and cl.id=p_class and sl.location_id=p_site and cl.status='published' and g.status='published' for update of sl;
 if not found then raise exception 'Invalid class';end if;
 for opt in select value from jsonb_array_elements(p_data->'slots') order by value->>'id' loop
 select * into strict o from public.occurrences where id=(opt->>'id')::uuid and location_id=p_site and session_id=p_class
 and status='scheduled' and starts_at>clock_timestamp() and starts_at=(opt->>'at')::timestamptz and updated_at=(opt->>'version')::timestamptz for update;
 if exists(select from public.enrollments where occurrence_id=o.id) or exists(select from public.campus_entries where slot=o.id and mark<>'unmarked')
 or not (exists(select from public.campus_options where slot=o.id) or exists(select from public.campus_entries where slot=o.id))
 or exists(select from public.lesson_teaching where occurrence_id=o.id and (leave_pending or override_lead))
 then raise exception 'Review lesson first';end if;
 update public.occurrences set status='cancelled',cancellation_reason=note where id=o.id;
 insert into public.campus_closures(original,reason,operator) values(o.id,note,auth.uid());
 end loop;
 for opt in select value from jsonb_array_elements(p_data->'slots') order by value->>'id' loop
 select * into strict o from public.occurrences where id=(opt->>'id')::uuid;
 at_local:=(o.starts_at at time zone o.timezone)+make_interval(days=>days);
 moment:=at_local at time zone o.timezone; finish:=moment+(o.ends_at-o.starts_at);
 if (moment at time zone o.timezone)<>at_local or ((moment-interval '1 hour') at time zone o.timezone)=at_local or
 exists(select from public.occurrences where session_id=p_class and location_id=p_site and status<>'cancelled' and starts_at<finish and ends_at>moment)
 then raise exception 'Conflict or DST' using errcode='23P01';end if;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(p_class,p_site,moment,finish,o.timezone) returning id into fresh;
 insert into public.occurrence_inventory(occurrence_id,capacity,reserved_count)
 select fresh,capacity,reserved_count from public.occurrence_inventory where occurrence_id=o.id and confirmed_count=0 and held_count=0;
 if not found then raise exception 'Inventory changed';end if;
 insert into public.campus_options(student,slot,charge_absent,grace)
 select student,fresh,charge_absent,grace from public.campus_options where slot=o.id;
 insert into public.campus_entries(student,slot,charge_absent)
 select student,fresh,charge_absent from public.campus_entries where slot=o.id order by student;
 update public.campus_entries e set cancel_policy=old.cancel_policy from public.campus_entries old where old.slot=o.id and e.student=old.student and e.slot=fresh;
 update public.campus_queue set slot=fresh,starts=moment where slot=o.id;
 update public.campus_closures set replacement=fresh where original=o.id;
 dates:=to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' → '||to_char(at_local,'YYYY-MM-DD HH24:MI')||' '||o.timezone;
 for sid in select student from public.campus_entries where slot=fresh union select student from public.campus_queue where slot=fresh union
 select t.student from public.campus_options t join public.campus_students s on s.id=t.student where t.slot=fresh and s.class_id=p_class and s.campus=p_site loop
 perform public.learning_notice(sid,'Lesson suspended. Replacement: '||dates||' · '||note,'停课及补课安排：'||dates||' · '||note);
 end loop;
 n:=n+1;
 end loop;
 return n;
end $$;
revoke all on function public.is_campus_owner(uuid,uuid),public.current_campus_lead(uuid,uuid),public.protect_secondary(),
 public.sweep_campus_offers(),public.learning_notice(uuid,text,text),public.control_notice(),
 public.campus_review(uuid),public.decide_credits(uuid,jsonb),public.group_identity(uuid,jsonb),
 public.closure_choices(uuid,uuid),public.close_and_replace(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.campus_review(uuid),public.decide_credits(uuid,jsonb),public.group_identity(uuid,jsonb),
 public.closure_choices(uuid,uuid),public.close_and_replace(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
