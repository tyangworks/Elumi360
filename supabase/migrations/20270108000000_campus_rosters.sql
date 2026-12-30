-- Imported records have no Auth identity. Campus delegation never grants provider membership.
create table public.campus_leads(
 invitation_id uuid primary key references public.provider_invitations on delete cascade,
 granted_by uuid references public.profiles on delete set null, granted_at timestamptz default now()
);
create table public.campus_students(
 id uuid primary key default gen_random_uuid(), org uuid not null references public.providers,
 campus uuid not null, class_id uuid not null, code text not null check(code ~ '^[A-Za-z0-9_-]{1,48}$'),
 label text not null check(length(btrim(label)) between 1 and 100 and label !~ '[[:cntrl:]]'),
 credits int not null check(credits between 0 and 1000000), revision uuid not null default gen_random_uuid(),
 foreign key(class_id,campus) references public.session_locations(session_id,location_id)
);
create unique index campus_student_number on public.campus_students(org,lower(code));
create index campus_student_list on public.campus_students(campus,class_id,code);
create table public.campus_entries(
 student uuid references public.campus_students, slot uuid references public.occurrences,
 mark text not null default 'unmarked' check(mark in ('present','late','absent','unmarked')),
 charge_absent boolean not null, revision uuid not null default gen_random_uuid(),
 actor uuid references public.profiles on delete set null,primary key(student,slot)
);
create index campus_slot_roll on public.campus_entries(slot,student);
create table public.campus_log(
 id uuid primary key default gen_random_uuid(), student uuid references public.campus_students,
 campus uuid not null references public.locations, class_id uuid not null references public.sessions,
 actor uuid references public.profiles on delete set null,action text not null,delta int not null,
 slot uuid references public.occurrences,created_at timestamptz not null default now()
);
create index campus_changes on public.campus_log(campus,class_id,created_at);
alter table public.campus_students enable row level security;
alter table public.campus_leads enable row level security;
alter table public.campus_entries enable row level security;
alter table public.campus_log enable row level security;
revoke all on public.campus_students,public.campus_leads,public.campus_entries,public.campus_log from public,anon,authenticated;

create function public.allowed_campus(loc uuid) returns uuid language sql stable security definer set search_path='' as $$
 select l.provider_id from public.locations l join public.providers p on p.id=l.provider_id
 where l.id=loc and l.status='active' and p.status='active' and
 (public.owns_booking_rules(l.provider_id) or exists(
 select from public.campus_leads a join public.provider_invitations i on i.id=a.invitation_id
 where i.provider_id=l.provider_id and i.teacher_location_id=l.id and i.accepted_by_profile_id=auth.uid() and i.status='accepted'))
$$;
create function public.campus_list() returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',l.id,'org',p.id,'name',l.name,'provider',p.name,'owner',public.owns_booking_rules(p.id),
 'team',case when public.owns_booking_rules(p.id) then array(
 select jsonb_build_object('id',i.id,'name',coalesce(nullif(u.display_name,''),i.email),'lead',a.invitation_id is not null)
 from public.provider_invitations i join public.profiles u on u.id=i.accepted_by_profile_id left join public.campus_leads a on i.id=a.invitation_id
 where i.provider_id=p.id and i.teacher_location_id=l.id and i.status='accepted' order by i.id) else array[]::jsonb[] end,
 'classes',array(select jsonb_build_object('id',s.id,'en',g.title_en||' · '||s.title_en,'zh',coalesce(g.title_zh,g.title_en)||' · '||coalesce(s.title_zh,s.title_en))
 from public.session_locations sl join public.sessions s on s.id=sl.session_id join public.programs g on g.id=s.program_id
 where sl.location_id=l.id and g.provider_id=p.id and (s.status='published' or exists(select from public.campus_students st where st.class_id=s.id and st.campus=l.id)) order by s.title_en,s.id))
 from public.locations l join public.providers p on p.id=l.provider_id where public.allowed_campus(l.id)=p.id order by p.name,l.name,l.id))
$$;
create function public.campus_change(p_location uuid,p_class uuid,p_action text,p_data jsonb)
returns int language plpgsql security definer set search_path='' as $$
declare
 provider uuid:=public.allowed_campus(p_location); item public.campus_students; entry public.campus_entries;
 amount int; n int; moment timestamptz; finish timestamptz; lesson uuid; status_value text; change_by int; seat_count int;
begin
 if provider is null then raise exception 'Campus access required' using errcode='42501';end if;
 if p_action in ('grant','revoke') then
 if not public.owns_booking_rules(provider) then raise exception 'Owner required' using errcode='42501';end if;
 perform 1 from public.provider_invitations where id=(p_data->>'id')::uuid and teacher_location_id=p_location and provider_id=provider and status='accepted' for update;
 if not found then raise exception 'Inactive invitation';end if;
 if p_action='grant' then
 insert into public.campus_leads(invitation_id,granted_by) values((p_data->>'id')::uuid,auth.uid()) on conflict do nothing;
 else delete from public.campus_leads where invitation_id=(p_data->>'id')::uuid;end if;
 return 1;
 end if;
 perform 1 from public.session_locations sl join public.sessions s on s.id=sl.session_id join public.programs g on g.id=s.program_id
 where sl.location_id=p_location and s.id=p_class and g.provider_id=provider
 and (p_action='mark' or (s.status='published' and g.status='published')) for update of sl;
 if not found then raise exception 'Invalid class' using errcode='42501';end if;
 if p_action='import' then
 if jsonb_typeof(p_data) is distinct from 'array' or jsonb_array_length(p_data) not between 1 and 3000 then raise exception 'Invalid file';end if;
 with added as (
 insert into public.campus_students(org,campus,class_id,code,label,credits)
 select provider,p_location,p_class,btrim(x.code),btrim(x.label),x.credits
 from jsonb_to_recordset(p_data) x(code text,label text,credits integer) where x.credits between 0 and 100000
 returning id,credits)
 insert into public.campus_log(student,campus,class_id,actor,action,delta)
 select id,p_location,p_class,auth.uid(),'import',credits from added;
 get diagnostics n=row_count;
 if n<>jsonb_array_length(p_data) then raise exception 'Invalid credits';end if;
 return n;
 elsif p_action='schedule' then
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
 if exists(select from public.campus_students u where u.campus=p_location and u.class_id=p_class and u.credits<=(
 select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot where e.student=u.id and e.mark='unmarked' and o.status<>'cancelled'))
 then raise exception 'Insufficient credits' using errcode='P0020';end if;
 insert into public.occurrences(session_id,location_id,starts_at,ends_at,timezone) values(p_class,p_location,moment,finish,'America/Toronto') returning id into lesson;
 insert into public.occurrence_inventory(occurrence_id,capacity,reserved_count) values(lesson,seat_count,seat_count);
 insert into public.campus_entries(student,slot,charge_absent)
 select id,lesson,coalesce((public.read_booking_rules(provider)->>'charge_absent')::boolean,false) from public.campus_students where campus=p_location and class_id=p_class;
 return seat_count;
 elsif p_action in ('renew','mark') then
 select * into strict item from public.campus_students where campus=p_location and class_id=p_class and id=(p_data->>'id')::uuid for update;
 if p_action='renew' then
 amount:=(p_data->>'units')::int;
 if amount not between 1 and 100000 or item.revision::text is distinct from p_data->>'revision' then raise exception 'Refresh' using errcode='40001';end if;
 change_by:=amount;
 else
 lesson:=(p_data->>'slot')::uuid;
 perform 1 from public.occurrences where id=lesson and session_id=p_class and location_id=p_location and starts_at<=now() and status in ('scheduled','completed') for share;
 if not found then raise exception 'Not started';end if;
 select * into strict entry from public.campus_entries where student=item.id and slot=lesson for update;
 status_value:=p_data->>'mark';
 if entry.revision::text is distinct from p_data->>'revision' then raise exception 'Refresh' using errcode='40001';end if;
 if entry.mark=status_value then return 0;end if;
 change_by:=(entry.mark in ('present','late') or (entry.mark='absent' and entry.charge_absent))::int-
 (status_value in ('present','late') or (status_value='absent' and entry.charge_absent))::int;
 update public.campus_entries set mark=status_value,revision=gen_random_uuid(),actor=auth.uid() where student=item.id and slot=lesson;
 end if;
 if item.credits+change_by<(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot where e.student=item.id and e.mark='unmarked' and o.status<>'cancelled')
 then raise exception 'Insufficient credits' using errcode='P0020';end if;
 update public.campus_students set credits=credits+change_by,revision=gen_random_uuid() where id=item.id;
 insert into public.campus_log(student,campus,class_id,actor,action,delta,slot)
 values(item.id,p_location,p_class,auth.uid(),coalesce(status_value,p_action),change_by,lesson);
 return 1;
 end if;
 raise exception 'Unsupported operation';
end $$;
create function public.campus_page(p_location uuid,p_class uuid,p_slot text,p_query text,p_page int,p_size int,p_month text,p_online boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare provider uuid:=public.allowed_campus(p_location); lesson uuid:=nullif(p_slot,'')::uuid;
 month_start date:=coalesce((nullif(p_month,'')||'-01')::date,date_trunc('month',now() at time zone 'America/Toronto')::date);
 lo timestamptz:=month_start::timestamp at time zone 'America/Toronto'; hi timestamptz:=(month_start+interval '1 month') at time zone 'America/Toronto';
begin
 if provider is null or not exists(select from public.session_locations sl join public.sessions s on s.id=sl.session_id join public.programs g on g.id=s.program_id where sl.location_id=p_location and sl.session_id=p_class and g.provider_id=provider)
 then raise exception 'Denied' using errcode='42501';end if;
 if p_page is null or p_size is null or p_page not between 1 and 1000000 or p_size not between 1 and 500 or length(p_query)>100 then raise exception 'Bad page';end if;
 return (
 with roster as materialized (
 select u.id,u.code,u.label,u.credits,u.revision from public.campus_students u
 where not p_online and u.campus=p_location and u.class_id=p_class and (lesson is null or exists(select from public.campus_entries where student=u.id and slot=lesson))
 union all
 select distinct c.id,left(c.id::text,8),c.display_name,null::int,null::uuid
 from public.enrollments e join public.occurrences o on o.id=e.occurrence_id join public.family_children c on c.id=e.child_id and c.profile_id=e.family_profile_id
 where p_online and e.provider_id=provider and e.status='confirmed' and e.quantity=1 and o.location_id=p_location and o.session_id=p_class and o.status<>'cancelled'
 ), matches as materialized (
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
create function public.guard_campus_slot() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.campus_entries where slot=old.id) and (
 old.session_id is distinct from new.session_id or old.location_id is distinct from new.location_id or
 (old.status='cancelled' and new.status<>'cancelled') or
 ((new.status='cancelled' or old.starts_at<>new.starts_at or old.ends_at<>new.ends_at) and exists(select from public.campus_entries where slot=old.id and mark<>'unmarked')))
 then raise exception 'Imported roster conflict';end if;
 return new;
end $$;
create trigger guard_campus_slot before update on public.occurrences for each row execute function public.guard_campus_slot();
revoke all on function public.allowed_campus(uuid),public.campus_list(),public.campus_change(uuid,uuid,text,jsonb),public.campus_page(uuid,uuid,text,text,int,int,text,boolean),public.guard_campus_slot() from public,anon,authenticated;
grant execute on function public.campus_list(),public.campus_change(uuid,uuid,text,jsonb),public.campus_page(uuid,uuid,text,text,int,int,text,boolean) to authenticated;
