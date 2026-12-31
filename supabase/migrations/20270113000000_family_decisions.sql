-- Read state is not an acknowledgement. Only the intended recipient can confirm.
revoke update on public.notifications from authenticated;
grant update(read_at) on public.notifications to authenticated;
create table public.closure_receipts(
 note uuid primary key references public.notifications on delete cascade,
 student uuid not null references public.campus_students,
 child uuid not null references public.family_children on delete cascade,
 lesson uuid not null references public.occurrences, acknowledged timestamptz
);
create index closure_counts on public.closure_receipts(student,lesson);
create table public.name_checks(
 id uuid primary key default gen_random_uuid(), student uuid not null references public.campus_students,
 secondary uuid not null references public.campus_people, child uuid not null references public.family_children on delete cascade,
 source_version uuid not null, main_version uuid not null, revision uuid not null, entries jsonb not null,
 owner_id uuid references public.profiles on delete set null, evidence text not null check(length(trim(evidence)) between 1 and 300),
 created_at timestamptz not null default now(), expires timestamptz not null default now()+interval '7 days',
 state text not null default 'pending' check(state in ('pending','declined','combined','withdrawn'))
);
create index checks_student on public.name_checks(student);
create unique index one_source_check on public.name_checks(secondary) where state='pending';
create table public.name_votes(
 request uuid references public.name_checks on delete cascade, guardian uuid references public.profiles on delete cascade,
 approved boolean, voted_at timestamptz, primary key(request,guardian)
);
create index guardian_checks on public.name_votes(guardian);
alter table public.closure_receipts enable row level security;
alter table public.name_checks enable row level security;
alter table public.name_votes enable row level security;
revoke all on public.closure_receipts,public.name_checks,public.name_votes from public,anon,authenticated;

create function public.family_members(k uuid) returns setof uuid language sql stable set search_path='' as $$
 select profile_id from public.family_children where id=k union select member from public.child_delegates where child=k and accepted is not null
$$;
create function public.notify_closure(sid uuid,slot_id uuid,dates text,reason text) returns void
language plpgsql security definer set search_path='' as $$
declare k uuid;
begin
 select a.child into k from public.campus_people a join public.campus_students s on s.person=a.id
 join public.family_children c on c.id=a.child and c.profile_id=a.recipient where s.id=sid;
 if k is null then return;end if;
 with sent as (insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select member,'system','Schedule change','停课与补课','Replacement: '||dates||' · '||reason,'停课及补课：'||dates||' · '||reason,'/account/family#claims'
 from public.family_members(k) member returning id)
 insert into public.closure_receipts(note,student,child,lesson) select id,sid,k,slot_id from sent;
end $$;
create function public.confirm_receipt(p_note uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update public.closure_receipts r set acknowledged=coalesce(r.acknowledged,now())
 from public.notifications n,public.campus_students s,public.campus_people a
 where r.note=p_note and n.id=r.note and n.profile_id=auth.uid() and s.id=r.student and s.person=a.id and a.child=r.child and public.child_access(r.child);
 if not found then raise exception 'No access';end if;
 update public.notifications set read_at=coalesce(read_at,now()) where id=p_note and profile_id=auth.uid();
end $$;
create function public.inbox_tasks() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('receipts',array(
 select jsonb_build_object('id',n.id,'ack',r.acknowledged,'child',c.display_name,'campus',l.name,'course',cl.title_en,'zh',cl.title_zh)
 from public.notifications n join public.closure_receipts r on r.note=n.id join public.campus_students s on s.id=r.student
 join public.campus_people a on a.id=s.person and a.child=r.child join public.family_children c on c.id=r.child
 join public.occurrences o on o.id=r.lesson join public.locations l on l.id=o.location_id join public.sessions cl on cl.id=o.session_id
 where n.profile_id=auth.uid() and public.child_access(r.child)),
 'checks',array(select jsonb_build_object('id',q.id,'child',c.display_name,'provider',p.name,'until',q.expires,'approved',v.approved)
 from public.name_votes v join public.name_checks q on q.id=v.request join public.family_children c on c.id=q.child
 join public.campus_students s on s.id=q.student join public.campus_people a on a.id=s.person and a.child=q.child join public.providers p on p.id=s.org
 where v.guardian=auth.uid() and public.child_access(q.child) and q.state='pending' and q.expires>now() order by q.created_at))
$$;
create function public.vote_identity(p_id uuid,p_accept boolean,p_code text) returns void language plpgsql security definer set search_path='' as $$
declare q public.name_checks;
begin
 select * into strict q from public.name_checks where id=p_id and state='pending' and expires>now() and public.child_access(child) for update;
 if p_accept is null or (p_accept and not exists(select from public.campus_people where id=q.secondary and lower(code)=lower(trim(p_code)) and version=q.source_version and child is null)) then raise exception 'Check ID';end if;
 update public.name_votes set approved=p_accept,voted_at=now() where request=q.id and guardian=auth.uid() and (approved is null or not p_accept);
 if not found then raise exception 'Not invited';end if;
 if not p_accept then update public.name_checks set state='declined' where id=q.id;end if;
end $$;
create function public.link_snapshot(src uuid,k uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('classes',array(select revision from public.campus_students where person=src order by id),
 'delegates',array(select id from public.child_delegates where child=k and accepted is not null order by id))
$$;
create or replace function public.group_identity(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare q public.name_checks; k uuid; r public.campus_students; a public.campus_people; link public.identity_links; src uuid; ids uuid[]; undo boolean:=p_data->>'action'='undo';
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
 if ids is null then raise exception 'Missing records';end if;
 select child into k from public.campus_people where id=r.person;
 if p_data->>'request' is not null or exists(select from public.campus_students where person=src and lower(trim(label))<>lower(trim(r.label)))
 or exists(select from public.child_delegates where child=k and accepted is not null) then
 perform 1 from public.family_children where id=k for update;
 perform 1 from public.child_delegates where child=k for update;
 select * into strict q from public.name_checks where id=(p_data->>'request')::uuid and state='pending' and expires>now() and child=k and student=r.id and secondary=src
 and source_version=a.version and revision=r.revision and main_version=(select version from public.campus_people where id=r.person)
 and entries=public.link_snapshot(src,k) for update;
 if exists(select from public.family_members(k) m where not exists(select from public.name_votes where request=q.id and guardian=m and approved is true))
 then raise exception 'Missing consent' using errcode='P0034'; end if;
 update public.name_checks set state='combined' where id=q.id;
 end if;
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


create function public.verify_identity(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_students; a public.campus_people; src public.campus_people; q public.name_checks;
begin
 select * into strict r from public.campus_students where id=p_student and public.owns_booking_rules(org) and public.allowed_campus(campus)=org for update;
 if p_data->>'action'='withdraw' then
 update public.name_checks set state='withdrawn' where student=r.id and id=(p_data->>'id')::uuid and state='pending';
 if not found then raise exception 'Stale';end if;return;
 end if;
 select * into strict a from public.campus_people where id=r.person and child is not null for update;
 if p_data->>'action'='finish' then
 select * into strict q from public.name_checks where student=r.id and id=(p_data->>'id')::uuid and state='pending';
 perform public.group_identity(r.id,jsonb_build_object('action','combine','request',q.id,'version',q.revision,'sourceVersion',q.source_version,'person',q.secondary,'reason',q.evidence));
 return;
 end if;
 if p_data->>'action' is distinct from 'start' then raise exception 'Bad action';end if;
 select * into strict src from public.campus_people where org=r.org and id<>a.id and lower(code)=lower(trim(p_data->>'code')) and child is null and coalesce(expires<=now(),true) for update;
 if not exists(select from public.campus_students where person=src.id and trim(label)=trim(p_data->>'name'))
 or exists(select from public.campus_students s join public.campus_students t on s.campus=t.campus and s.class_id=t.class_id where s.person=src.id and t.person=r.person)
 then raise exception 'Verify student';end if;
 update public.name_checks set state='withdrawn' where secondary=src.id and expires<=now() and state='pending';
 insert into public.name_checks(student,secondary,child,source_version,main_version,revision,entries,owner_id,evidence)
 values(r.id,src.id,a.child,src.version,a.version,r.revision,public.link_snapshot(src.id,a.child),auth.uid(),trim(p_data->>'reason')) returning * into q;
 insert into public.name_votes(request,guardian) select q.id,m from public.family_members(a.child) m;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select guardian,'system','Student identity check','学员档案授权','Verify the secondary student ID before sharing history.','请核验副档学号后再授权共享学习历史。','/account/notifications'
 from public.name_votes where request=q.id;
end $$;
create or replace function public.close_and_replace(p_site uuid,p_class uuid,p_data jsonb) returns int language plpgsql security definer set search_path='' as $$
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
 perform public.notify_closure(sid,fresh,dates,note);
 end loop;
 n:=n+1;
 end loop;
 return n;
end $$;

-- Candidate times are private offers for this registration, in the same class and campus.
create function public.makeup_times(sid uuid,old_id uuid) returns jsonb language sql stable set search_path='' as $$
 select to_jsonb(array(
 select jsonb_build_object('slot',o.id,'at',o.starts_at,'weekday',extract(isodow from o.starts_at at time zone o.timezone)=extract(isodow from initial.starts_at at time zone initial.timezone))
 from public.campus_students s join public.campus_people a on a.id=s.person
 join public.campus_entries e on e.student=s.id and e.slot=old_id
 join public.campus_closures h on h.replacement=old_id join public.occurrences initial on initial.id=h.original
 join public.occurrences prev on prev.id=old_id
 join public.campus_options opt on opt.student=s.id join public.occurrences o on o.id=opt.slot
 cross join lateral (select coalesce(e.cancel_policy,public.read_booking_rules(s.org)) rules) settings
 where s.id=sid and e.mark='unmarked' and prev.status='scheduled' and prev.starts_at>now()
 and public.campus_cutoff(s.org,e.cancel_policy,prev.starts_at) and coalesce((rules->>'allow_makeup')::boolean,true)
 and o.id<>prev.id and o.session_id=s.class_id and o.location_id=s.campus and o.status='scheduled'
 and o.starts_at>greatest(now(),initial.starts_at) and o.ends_at-o.starts_at=prev.ends_at-prev.starts_at
 and ((rules->>'makeup_days') is null or o.starts_at<=initial.starts_at+make_interval(days=>(rules->>'makeup_days')::int))
 and public.campus_space(o.id)>0 and not exists(select from public.campus_queue where slot=o.id and student=s.id)
 and not exists(select from public.campus_people f join public.campus_students t on t.person=f.id join public.campus_entries booked on booked.student=t.id
 join public.occurrences x on x.id=booked.slot where f.child=a.child and x.id<>old_id and x.status<>'cancelled' and x.starts_at<o.ends_at and o.starts_at<x.ends_at)
 and not exists(select from public.enrollments w join public.occurrences x on x.id=w.occurrence_id where w.child_id=a.child and w.status in ('confirmed','pending_payment')
 and x.status<>'cancelled' and x.starts_at<o.ends_at and o.starts_at<x.ends_at)
 order by (extract(isodow from o.starts_at at time zone o.timezone)=extract(isodow from initial.starts_at at time zone initial.timezone)) desc,
 abs(extract(epoch from ((o.starts_at at time zone o.timezone)::time-(initial.starts_at at time zone initial.timezone)::time))),
 abs(extract(epoch from o.starts_at-prev.starts_at)),o.id limit 5))
$$;
alter function public.campus_statement(uuid,boolean) rename to statement_before_makeup;
create function public.campus_statement(p_student uuid,p_owner boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb:=public.statement_before_makeup(p_student,p_owner);
begin
 if p_owner then return base;end if;
 return jsonb_set(base,'{entries}',to_jsonb(array(select case when h.original is null then j.item else j.item||jsonb_build_object('makeups',public.makeup_times(p_student,h.replacement)) end
 from jsonb_array_elements(base->'entries') with ordinality j(item,seq) left join public.campus_closures h on h.replacement=(j.item->>'slot')::uuid order by j.seq)));
end $$;
create function public.choose_makeup(p_student uuid,p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare k uuid; lesson uuid:=(p_data->>'slot')::uuid; dest uuid:=(p_data->>'target')::uuid; t timestamptz:=(p_data->>'time')::timestamptz;
begin
 select a.child into strict k from public.campus_students s join public.campus_people a on a.id=s.person where s.id=p_student and public.child_access(a.child) for update of s,a;
 perform 1 from public.child_delegates where child=k and member=auth.uid() for share;
 perform 1 from public.occurrences where id in (lesson,dest) order by id for update;
 if not public.child_access(k) or not exists(select from jsonb_array_elements(public.makeup_times(p_student,lesson)) x
 where (x->>'slot')::uuid=dest and (x->>'at')::timestamptz=t) then raise exception 'Unavailable' using errcode='P0031';end if;
 perform public.release_campus_seat(p_student,p_data,'swap');
 perform public.take_campus_seat(p_student,dest,t,'reserve');
end $$;
create function public.org_inbox(p_org uuid,p_view text,p_page int) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare boss boolean:=public.owns_booking_rules(p_org);
begin
 if p_page not between 1 and 100000 or p_page is null or p_view not in ('pending','issues','history','checks','receipts') then raise exception 'Bad page';end if;
 return to_jsonb(array(
 with roster as materialized (
 select s.id,s.code,s.label,s.revision,s.credits,s.campus,l.name site,cl.title_en title,cl.title_zh zh
 from public.campus_students s join public.locations l on l.id=s.campus join public.sessions cl on cl.id=s.class_id
 where s.org=p_org and public.allowed_campus(s.campus)=p_org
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
revoke all on function public.notify_closure(uuid,uuid,text,text),public.family_members(uuid),public.link_snapshot(uuid,uuid),
 public.statement_before_makeup(uuid,boolean),public.makeup_times(uuid,uuid),
 public.campus_statement(uuid,boolean),public.confirm_receipt(uuid),public.inbox_tasks(),public.vote_identity(uuid,boolean,text),
 public.verify_identity(uuid,jsonb),public.choose_makeup(uuid,jsonb),public.org_inbox(uuid,text,int) from public,anon,authenticated;
grant execute on function public.campus_statement(uuid,boolean),public.confirm_receipt(uuid),public.inbox_tasks(),public.vote_identity(uuid,boolean,text),
 public.verify_identity(uuid,jsonb),public.choose_makeup(uuid,jsonb),public.org_inbox(uuid,text,int) to authenticated;
notify pgrst,'reload schema';
