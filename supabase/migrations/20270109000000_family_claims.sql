-- One durable identity per provider code; one balance per class registration.
create table public.campus_people(
 id uuid primary key, org uuid not null references public.providers, code text not null,
 child uuid references public.family_children on delete set null,
 recipient uuid references public.profiles on delete set null,
 email_digest bytea, code_digest bytea, expires timestamptz,
 version uuid not null default gen_random_uuid(),
 unique(org,child)
);
alter table public.campus_people enable row level security;
revoke all on public.campus_people from public,anon,authenticated;
create unique index campus_people_number on public.campus_people(org,lower(code));
create index campus_pending on public.campus_people(email_digest) where code_digest is not null;
lock table public.campus_students in share row exclusive mode;
insert into public.campus_people(id,org,code) select id,org,code from public.campus_students;
alter table public.campus_students add column person uuid references public.campus_people;
update public.campus_students set person=id;
alter table public.campus_students alter column person set not null;
create unique index campus_registration on public.campus_students(person,campus,class_id);
-- Number uniqueness now belongs to the identity, not the registration.
drop index public.campus_student_number;
create function public.campus_identity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.person is null then
 new.person:=new.id;
 insert into public.campus_people(id,org,code) values(new.person,new.org,new.code);
 elsif not exists(select from public.campus_people where id=new.person and org=new.org and code=new.code) then
 raise exception 'Identity mismatch';end if;
 return new;
end $$;
create trigger campus_identity before insert on public.campus_students for each row execute function public.campus_identity();

create function public.family_invitation(p_student uuid,p_version text,p_action text,p_email text) returns text
language plpgsql security definer set search_path='' as $$
declare r public.campus_people; addr text:=lower(btrim(p_email)); secret text; uid uuid;
begin
 select a.* into strict r from public.campus_people a join public.campus_students s on s.person=a.id
 where s.id=p_student and public.owns_booking_rules(s.org) and public.allowed_campus(s.campus)=s.org for update of a;
 if r.version::text is distinct from p_version then raise exception 'Refresh' using errcode='40001';end if;
 if p_action='unlink' and r.child is not null then
 update public.campus_people set child=null,recipient=null,version=gen_random_uuid() where id=r.id;
 return 'ok';
 end if;
 if r.child is not null then raise exception 'Already linked';end if;
 if p_action='revoke' then
 update public.campus_people set recipient=null,code_digest=null,email_digest=null,expires=null,version=gen_random_uuid() where id=r.id;
 return 'ok';
 end if;
 if p_action is distinct from 'invite' or addr is null or length(addr)>254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Invalid email';end if;
 secret:=replace(gen_random_uuid()::text,'-','');
 select id into uid from auth.users where lower(email)=addr and email_confirmed_at is not null and deleted_at is null limit 1;
 update public.campus_people set recipient=uid,email_digest=sha256(convert_to(addr,'UTF8')),code_digest=sha256(convert_to(secret,'UTF8')),
 expires=now()+interval '168 hours',version=gen_random_uuid() where id=r.id;
 if uid is not null then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select uid,'system','Family invitation','学员认领邀请',left(name||' · Ask your provider for the private claim code.',500),left(name||' · 请向机构索取专属认领码。',500),'/account/family#claims' from public.providers where id=r.org;
 end if;
 return secret;
end $$;

create function public.claim_student(p_code text,p_child uuid) returns void language plpgsql security definer set search_path='' as $$
declare r public.campus_people;
begin
 if auth.uid() is null or length(btrim(p_code))<>32 then raise exception 'Invalid invitation';end if;
 select a.* into strict r from public.campus_people a join auth.users u on u.id=auth.uid()
 where a.code_digest=sha256(convert_to(lower(btrim(p_code)),'UTF8')) and a.expires>now() and a.child is null
 and (a.recipient is null or a.recipient=u.id) and a.email_digest=sha256(convert_to(lower(u.email),'UTF8'))
 and u.email_confirmed_at is not null and u.deleted_at is null
 and exists(select from public.providers where id=a.org and status='active') for update of a;
 perform 1 from public.family_children where id=p_child and profile_id=auth.uid() for update;
 if not found then raise exception 'Invalid invitation';end if;
 update public.campus_people set child=p_child,recipient=auth.uid(),code_digest=null,email_digest=null,expires=null,version=gen_random_uuid() where id=r.id;
end $$;
create unique index campus_one_time_code on public.campus_people(code_digest) where code_digest is not null;

create function public.family_registrations() returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(array(select jsonb_build_object('id',b.id,'child',c.display_name,'provider',v.name,'code',a.code,
 'class',s.title_en,'zh',s.title_zh,'program',g.title_en,'programZh',g.title_zh,'campus',l.name,'balance',b.credits,
 'held',(select count(*) from public.campus_entries e join public.occurrences o on o.id=e.slot where e.student=b.id and e.mark='unmarked' and o.status<>'cancelled'),
 'lessons',array(select jsonb_build_object('slot',o.id,'at',o.starts_at,'campus',loc.name,'class',cl.title_en,'zh',cl.title_zh,
 'mark',case when o.status='cancelled' then 'cancelled' else e.mark end,
 'cost',case when o.status<>'cancelled' and (e.mark in ('present','late') or (e.mark='absent' and e.charge_absent)) then 1 else 0 end)
 from public.campus_entries e join public.occurrences o on o.id=e.slot join public.sessions cl on cl.id=o.session_id join public.locations loc on loc.id=o.location_id
 where e.student=b.id order by o.starts_at desc),
 'changes',array(select jsonb_build_object('at',h.created_at,'campus',loc.name,'class',cl.title_en,'zh',cl.title_zh,'kind',h.action,'delta',h.delta)
 from public.campus_log h join public.sessions cl on cl.id=h.class_id join public.locations loc on loc.id=h.campus
 where h.student=b.id and h.action in ('import','renew','join','transfer','assign') order by h.created_at desc))
 from public.campus_people a join public.family_children c on c.id=a.child and c.profile_id=auth.uid()
 join public.campus_students b on b.person=a.id join public.providers v on v.id=a.org
 join public.locations l on l.id=b.campus join public.sessions s on s.id=b.class_id join public.programs g on g.id=s.program_id
 where a.recipient=auth.uid() order by c.display_name,v.name,s.title_en,b.id))
$$;

create index campus_codes on public.campus_students(org,lower(code));
create function public.claim_preview(p_code text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('provider',v.name,'code',a.code,'name',b.label)
 from public.campus_people a join auth.users u on u.id=auth.uid()
 join public.providers v on v.id=a.org and v.status='active'
 join public.campus_students b on b.person=a.id
 where a.code_digest=sha256(convert_to(lower(btrim(p_code)),'UTF8')) and a.expires>now() and a.child is null
 and (a.recipient is null or a.recipient=u.id) and a.email_digest=sha256(convert_to(lower(u.email),'UTF8'))
 and u.email_confirmed_at is not null and u.deleted_at is null limit 1
$$;

create function public.enroll_imported(p_student uuid,p_revision text,p_destination uuid,p_class uuid,p_action text,p_units int) returns void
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
 elsif p_action='transfer' and p_units=0 then
 if not exists(select from public.sessions where id=r.class_id and program_id=dest) then raise exception 'Different program' using errcode='P0021';end if;
 if exists(select from public.campus_entries e join public.occurrences o on o.id=e.slot where student=r.id and mark='unmarked' and o.status<>'cancelled')
 then raise exception 'Pending lessons' using errcode='P0022';end if;
 update public.campus_students set campus=p_destination,class_id=p_class,revision=gen_random_uuid() where id=r.id;
 result_id:=r.id;
 else raise exception 'Invalid request';end if;
 insert into public.campus_log(student,campus,class_id,actor,action,delta) values(result_id,p_destination,p_class,auth.uid(),p_action,p_units);
end $$;

create function public.check_campus_overlap() returns trigger language plpgsql security definer set search_path='' as $$
declare identity_id uuid;
begin
 select a.id into strict identity_id from public.campus_people a join public.campus_students s on s.person=a.id where s.id=new.student for update of a;
 if exists(select from public.campus_students s join public.campus_entries e on e.student=s.id join public.occurrences o on o.id=e.slot
 join public.occurrences n on n.id=new.slot where s.person=identity_id and s.id<>new.student and o.status<>'cancelled'
 and n.starts_at<o.ends_at and n.ends_at>o.starts_at) then raise exception 'Student overlap' using errcode='23P01';end if;
 return new;
end $$;
create trigger check_campus_overlap before insert on public.campus_entries for each row execute function public.check_campus_overlap();

alter function public.campus_page(uuid,uuid,text,text,int,int,text,boolean) rename to campus_page_internal;
create function public.campus_page(p_location uuid,p_class uuid,p_slot text,p_query text,p_page int,p_size int,p_month text,p_online boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb:=public.campus_page_internal(p_location,p_class,p_slot,p_query,p_page,p_size,p_month,p_online);
begin
 if p_online is not false or public.owns_booking_rules(public.allowed_campus(p_location)) is not true then return base;end if;
 return jsonb_set(base,'{rows}',coalesce((select jsonb_agg(x.value||jsonb_build_object('claim',case when a.child is not null then 'linked' when a.expires>now() then 'pending' else 'none' end,'claimVersion',a.version) order by seq)
 from jsonb_array_elements(base->'rows') with ordinality x(value,seq) join public.campus_students s on s.id=(x.value->>'id')::uuid join public.campus_people a on a.id=s.person),'[]'));
end $$;
revoke all on function public.campus_page_internal(uuid,uuid,text,text,int,int,text,boolean),public.campus_identity(),public.check_campus_overlap() from public,anon,authenticated;
revoke all on function public.campus_page(uuid,uuid,text,text,int,int,text,boolean),public.enroll_imported(uuid,text,uuid,uuid,text,int),public.family_invitation(uuid,text,text,text),public.claim_student(text,uuid),public.claim_preview(text),public.family_registrations() from public,anon,authenticated;
grant execute on function public.campus_page(uuid,uuid,text,text,int,int,text,boolean),public.enroll_imported(uuid,text,uuid,uuid,text,int),public.family_invitation(uuid,text,text,text),public.claim_student(text,uuid),public.claim_preview(text),public.family_registrations() to authenticated;
