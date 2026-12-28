create extension if not exists btree_gist with schema extensions;

-- One regular teacher per class and campus. Actual meetings are the conflict boundary.
create table public.class_leads (
 session_id uuid not null, campus_id uuid not null,
 invitation_id uuid not null references public.provider_invitations on delete cascade,
 primary key(session_id,campus_id),
 foreign key(session_id,campus_id) references public.session_locations on delete cascade
);
create table public.lesson_teaching (
 occurrence_id uuid primary key references public.occurrences on delete cascade,
 invitation_id uuid not null references public.provider_invitations on delete cascade,
 teacher_id uuid not null references public.profiles on delete cascade,
 during tstzrange not null,
 override_lead boolean not null default false,
 leave_pending boolean not null default false,
 revision uuid not null default gen_random_uuid(),
 constraint teacher_no_overlap exclude using gist (teacher_id with =, during with &&)
);
create table public.lesson_attendance (
 enrollment_id uuid primary key references public.enrollments on delete cascade,
 mark text not null check(mark in ('present','absent','late','unmarked')),
 recorded_by uuid references public.profiles on delete set null,
 recorded_at timestamptz not null default now()
);
create table public.lesson_events (
 id bigint generated always as identity primary key,
 occurrence_id uuid not null references public.occurrences on delete cascade,
 actor_id uuid references public.profiles on delete set null,
 kind text not null,
 teacher_id uuid references public.profiles on delete set null,
 enrollment_id uuid references public.enrollments on delete set null,
 created_at timestamptz not null default now()
);
create index lesson_events_lookup on public.lesson_events(occurrence_id,id desc);
create index lesson_teaching_invite on public.lesson_teaching(invitation_id);
create index class_leads_invite on public.class_leads(invitation_id);
alter table public.class_leads enable row level security;
alter table public.lesson_teaching enable row level security;
alter table public.lesson_attendance enable row level security;
alter table public.lesson_events enable row level security;
revoke all on public.class_leads,public.lesson_teaching,public.lesson_attendance,public.lesson_events from public,anon,authenticated;

-- Internal only. No family, leave or staff data is embedded in household notifications.
create function public.lesson_notice(p_id uuid,p_kind text,p_teacher uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare info record; en text; zh text; title text; title_zh text;
begin
 select g.provider_id,g.title_en,g.title_zh,s.title_en as class_en,s.title_zh as class_zh,l.name,
 to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' – '||to_char(o.ends_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' '||o.timezone as timing
 into info from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs g on g.id=s.program_id
 left join public.locations l on l.id=o.location_id where o.id=p_id;
 en:=left(concat_ws(' · ',info.title_en,info.class_en,info.name,info.timing),1000);
 zh:=left(concat_ws(' · ',info.title_zh,info.class_zh,info.name,info.timing),1000);
 select a,b into title,title_zh from (values
 ('cover','Substitute teacher arranged','已安排代课教师'),('change','Class time or campus changed','上课时间或校区已变更'),
 ('cancel','Class cancelled','课次已取消'),('restore','Class restored','课次已恢复'),
 ('leave','Teacher leave requested','教师请假待处理'),('assigned','Teaching assignment','授课安排'),
 ('replaced','Teaching assignment removed','已解除本次授课安排'),('declined','Leave request declined','请假未获批准'),
 ('open','Teacher needed','课次需要重新安排教师')) t(k,a,b) where k=p_kind;
 if p_teacher is not null then
   insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
   values(p_teacher,'system',title,title_zh, en,zh,'/provider/teaching');
 elsif p_kind in ('leave','open') then
   insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
   select profile_id,'system',title,title_zh,en,zh,'/provider/'||info.provider_id||'/teaching#lesson-'||p_id
   from public.provider_memberships where provider_id=info.provider_id and status='active';
 else
   insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
   select distinct e.family_profile_id,'system',title,title_zh,en,zh,'/account/enrollments'
   from public.enrollments e where e.occurrence_id=p_id and e.status in ('confirmed','waitlisted');
 end if;
end $$;

create function public.sync_lesson_teacher() returns trigger language plpgsql security definer set search_path='' as $$
declare prior public.lesson_teaching%rowtype; lead record; event text;
begin
 select * into prior from public.lesson_teaching where occurrence_id=new.id for update;
 if tg_op='UPDATE' then
   if (new.location_id,new.starts_at,new.ends_at,new.timezone,new.status) is not distinct from
   (old.location_id,old.starts_at,old.ends_at,old.timezone,old.status) then return new; end if;
   if new.status='cancelled' then event:='cancel';
   elsif new.status='scheduled' and old.status='cancelled' then event:='restore';
   elsif (new.location_id,new.starts_at,new.ends_at,new.timezone) is distinct from
   (old.location_id,old.starts_at,old.ends_at,old.timezone) then event:='change'; end if;
   if event='change' and (old.status<>'scheduled' or exists(select 1 from public.enrollments e join public.lesson_attendance a on a.enrollment_id=e.id where e.occurrence_id=new.id and a.mark<>'unmarked')) then
    raise exception 'Attendance or closed lesson prevents rescheduling' using errcode='22023';
   end if;
   if event is not null then
     perform public.lesson_notice(new.id,event);
     insert into public.lesson_events(occurrence_id,actor_id,kind,teacher_id) values(new.id,auth.uid(),event,prior.teacher_id);
   end if;
 end if;
 if prior.teacher_id is not null and new.location_id is distinct from old.location_id then
   raise exception 'Unassign teacher before changing campus' using errcode='22023';
 end if;
 if prior.teacher_id is not null then
   update public.lesson_teaching set during=case when new.status='cancelled' then 'empty'::tstzrange else tstzrange(new.starts_at,new.ends_at,'[)') end,
   leave_pending=leave_pending and new.status='scheduled',revision=gen_random_uuid() where occurrence_id=new.id;
   if event is not null then perform public.lesson_notice(new.id,event,prior.teacher_id); end if;
 elsif new.status='scheduled' and (tg_op='INSERT' or new.location_id is distinct from old.location_id) then
   select i.id,i.accepted_by_profile_id into lead from public.class_leads c join public.provider_invitations i on i.id=c.invitation_id
   join public.locations l on l.id=c.campus_id and l.status='active'
   where c.session_id=new.session_id and c.campus_id=new.location_id and i.status='accepted' for share of i;
   if found then
    insert into public.lesson_teaching(occurrence_id,invitation_id,teacher_id,during) values(new.id,lead.id,lead.accepted_by_profile_id,tstzrange(new.starts_at,new.ends_at,'[)'));
    perform public.lesson_notice(new.id,'assigned',lead.accepted_by_profile_id);
   end if;
 end if;
 return new;
end $$;
create trigger teaching_on_occurrence after insert or update of starts_at,ends_at,location_id,timezone,status on public.occurrences for each row execute function public.sync_lesson_teacher();

create function public.release_teacher_access() returns trigger language plpgsql security definer set search_path='' as $$
declare slot uuid;
begin
 delete from public.class_leads where invitation_id=new.id;
 for slot in delete from public.lesson_teaching t using public.occurrences o where t.invitation_id=new.id and t.occurrence_id=o.id and o.ends_at>now() and o.status='scheduled' returning t.occurrence_id loop
  perform public.lesson_notice(slot,'open');
  insert into public.lesson_events(occurrence_id,actor_id,kind,teacher_id) values(slot,auth.uid(),'revoked',old.accepted_by_profile_id);
 end loop;
 return new;
end $$;
create trigger release_teacher_access after update of status on public.provider_invitations for each row when (old.status='accepted' and new.status='revoked' and old.teacher_location_id is not null) execute function public.release_teacher_access();

create function public.manage_lesson(p_id uuid,p_action text,p_expected text,p_target uuid default null,p_start text default null,p_end text default null)
returns void language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); o public.occurrences%rowtype; org uuid; old_slot public.lesson_teaching%rowtype;
 teacher uuid; item record; member boolean; changed boolean; marker text;
begin
 if uid is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into strict o from public.occurrences where id=p_id for update;
 select g.provider_id into org from public.sessions s join public.programs g on g.id=s.program_id where s.id=o.session_id;
 member:=public.location_is_member(org);
 select * into old_slot from public.lesson_teaching where occurrence_id=p_id for update;
 if p_action in ('leave','withdraw') then
  if old_slot.teacher_id is distinct from uid or not exists(select 1 from public.provider_invitations i join public.locations l on l.id=i.teacher_location_id and l.status='active' where i.id=old_slot.invitation_id and i.status='accepted' and i.accepted_by_profile_id=uid) then
    raise exception 'Not assigned' using errcode='42501';
  end if;
 elsif member is not true then raise exception 'Membership required' using errcode='42501'; end if;
 marker:=extract(epoch from o.updated_at)::text||':'||coalesce(old_slot.revision::text,'');
 if p_expected is distinct from marker then raise exception 'Reload' using errcode='40001'; end if;
 if p_action in ('present','absent','late','unmarked') then
   if o.status='cancelled' or (o.starts_at at time zone o.timezone)::date>(now() at time zone o.timezone)::date then raise exception 'Wrong date'; end if;
   perform 1 from public.enrollments where id=p_target and occurrence_id=p_id and provider_id=org and status='confirmed' for update;
   if not found then raise exception 'Not confirmed'; end if;
   if coalesce((select mark from public.lesson_attendance where enrollment_id=p_target),'unmarked') is distinct from p_start then raise exception 'Reload' using errcode='40001'; end if;
   insert into public.lesson_attendance(enrollment_id,mark,recorded_by) values(p_target,p_action,uid)
   on conflict(enrollment_id) do update set mark=excluded.mark,recorded_by=uid,recorded_at=now() where lesson_attendance.mark<>excluded.mark;
   if found then insert into public.lesson_events(occurrence_id,actor_id,kind,enrollment_id) values(p_id,uid,p_action,p_target); end if;
   return;
 end if;
 if o.status<>'scheduled' or o.ends_at<=now() then raise exception 'Lesson closed'; end if;
 if p_action='move' then
   perform public.provider_update_occurrence(p_id,jsonb_build_object('starts_at',p_start,'ends_at',p_end,'timezone',o.timezone,'location_id',o.location_id,'provenance',o.provenance,'generation_key',o.generation_key),o.updated_at);
   return;
 end if;
 if p_action in ('leave','withdraw','decline') then
   if old_slot.teacher_id is null or old_slot.leave_pending=(p_action='leave') then raise exception 'Invalid leave transition'; end if;
   update public.lesson_teaching set leave_pending=p_action='leave',revision=gen_random_uuid() where occurrence_id=p_id;
   insert into public.lesson_events(occurrence_id,actor_id,kind,teacher_id) values(p_id,uid,p_action,old_slot.teacher_id);
   if p_action='leave' then perform public.lesson_notice(p_id,'leave');
   elsif p_action='decline' then perform public.lesson_notice(p_id,'declined',old_slot.teacher_id); end if;
   return;
 end if;
 if p_action='clear' then
   delete from public.lesson_teaching where occurrence_id=p_id;
   if found then
    perform public.lesson_notice(p_id,'replaced',old_slot.teacher_id);
    insert into public.lesson_events(occurrence_id,actor_id,kind,teacher_id) values(p_id,uid,'clear',old_slot.teacher_id);
   end if;
   return;
 end if;
 if p_action is null or p_action not in ('lead','assign') then raise exception 'Invalid operation'; end if;
 select i.accepted_by_profile_id into teacher from public.provider_invitations i join public.locations l on l.id=i.teacher_location_id
 where i.id=p_target and i.provider_id=org and i.status='accepted' and l.id=o.location_id and l.status='active' for share of i,l;
 if teacher is null then raise exception 'Campus permission required' using errcode='42501'; end if;
 if p_action='lead' then
   insert into public.class_leads(session_id,campus_id,invitation_id) values(o.session_id,o.location_id,p_target)
   on conflict(session_id,campus_id) do update set invitation_id=excluded.invitation_id;
 elsif teacher=old_slot.teacher_id and old_slot.leave_pending then raise exception 'Choose another teacher'; end if;
 for item in
   select x.id,x.starts_at,x.ends_at,t.teacher_id,t.override_lead,t.leave_pending
   from public.occurrences x left join public.lesson_teaching t on t.occurrence_id=x.id
   where x.session_id=o.session_id and x.location_id=o.location_id and x.status='scheduled' and x.ends_at>now()
   and (case when p_action='lead' then not coalesce(t.override_lead or t.leave_pending,false) else x.id=p_id end)
   order by x.id for update of x
 loop
   changed:=item.teacher_id is distinct from teacher;
   insert into public.lesson_teaching(occurrence_id,invitation_id,teacher_id,during,override_lead)
   values(item.id,p_target,teacher,tstzrange(item.starts_at,item.ends_at,'[)'),p_action='assign')
   on conflict(occurrence_id) do update set invitation_id=excluded.invitation_id,teacher_id=excluded.teacher_id,
   during=excluded.during,override_lead=excluded.override_lead,leave_pending=false,revision=gen_random_uuid();
   if changed then
    perform public.lesson_notice(item.id,'assigned',teacher);
    if item.teacher_id is not null then
      perform public.lesson_notice(item.id,'replaced',item.teacher_id);
      perform public.lesson_notice(item.id,'cover');
    end if;
    insert into public.lesson_events(occurrence_id,actor_id,kind,teacher_id) values(item.id,uid,case when item.leave_pending then 'cover' else p_action end,teacher);
   end if;
 end loop;
end $$;

create function public.lesson_board(p_provider uuid default null) returns setof jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'id',o.id,'session',s.id,'organization',p.name,'course',g.title_en,'courseZh',g.title_zh,'title',s.title_en,'titleZh',s.title_zh,
 'campus',l.name,'timezone',o.timezone,'start',to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD"T"HH24:MI'),
 'end',to_char(o.ends_at at time zone o.timezone,'YYYY-MM-DD"T"HH24:MI'),
 'expected',extract(epoch from o.updated_at)::text||':'||coalesce(t.revision::text,''),
 'state',o.status,'editable',o.status='scheduled' and o.ends_at>now(),
 'checkable',o.status<>'cancelled' and (o.starts_at at time zone o.timezone)::date<=(now() at time zone o.timezone)::date,
 'pending',coalesce(t.leave_pending,false),'override',coalesce(t.override_lead,false),
 'teacher',case when p_provider is not null then coalesce(nullif(btrim(u.display_name),''),i.email) end,
 'teacherInvite',t.invitation_id,'lead',c.invitation_id,
 'choices',case when p_provider is not null then coalesce((
    select jsonb_agg(jsonb_build_object('id',a.id,'name',concat_ws(' · ',nullif(btrim(pro.display_name),''),a.email)) order by a.email)
    from public.provider_invitations a join public.profiles pro on pro.id=a.accepted_by_profile_id
    where a.provider_id=p.id and a.teacher_location_id=l.id and l.status='active' and a.status='accepted'
 ),'[]'::jsonb) else '[]'::jsonb end,
 'roster',case when p_provider is not null then coalesce((
    select jsonb_agg(jsonb_build_object('id',e.id,'name',coalesce(ch.display_name,'#'||upper(left(e.id::text,8))),
    'quantity',e.quantity,'mark',coalesce(att.mark,'unmarked')) order by e.created_at,e.id)
    from public.enrollments e left join public.family_children ch on ch.id=e.child_id and ch.profile_id=e.family_profile_id
    left join public.lesson_attendance att on att.enrollment_id=e.id where e.provider_id=p.id and e.occurrence_id=o.id and e.status='confirmed'
 ),'[]'::jsonb) else '[]'::jsonb end
 )
 from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs g on g.id=s.program_id join public.providers p on p.id=g.provider_id
 left join public.locations l on l.id=o.location_id and l.provider_id=p.id
 left join public.lesson_teaching t on t.occurrence_id=o.id
 left join public.class_leads c on c.session_id=s.id and c.campus_id=l.id
 left join public.provider_invitations i on i.id=t.invitation_id
 left join public.profiles u on u.id=t.teacher_id
 where (p_provider is not null and p.id=p_provider and public.location_is_member(p.id))
 or (p_provider is null and t.teacher_id=auth.uid() and i.status='accepted' and i.accepted_by_profile_id=auth.uid() and i.teacher_location_id=l.id and l.status='active' and o.ends_at>now())
 order by coalesce(t.leave_pending,false) desc,(o.ends_at<=now()),case when o.ends_at>now() then o.starts_at end,o.starts_at desc;
$$;
revoke all on function public.lesson_notice(uuid,text,uuid),public.sync_lesson_teacher(),public.release_teacher_access(),public.manage_lesson(uuid,text,text,uuid,text,text),public.lesson_board(uuid) from public,anon,authenticated;
grant execute on function public.manage_lesson(uuid,text,text,uuid,text,text),public.lesson_board(uuid) to authenticated;
