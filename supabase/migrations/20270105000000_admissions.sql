-- Provider-only follow-ups. The family identity must already have an inquiry or enrollment.
create table public.admission_events(
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.providers on delete cascade,
 family_id uuid not null references public.profiles on delete cascade,
 actor uuid references public.profiles on delete set null,
 note text not null check(length(note)<=1000),
 due date,closed boolean not null default false,
 slot uuid references public.occurrences on delete set null,
 created_at timestamptz not null default clock_timestamp(),
 unique(provider_id,family_id,slot)
);
create index admission_events_family on public.admission_events(provider_id,family_id,created_at desc);
create table public.renewal_settings(
 provider_id uuid primary key references public.providers on delete cascade,
 low_units int check(low_units between 0 and 100000),
 days_left int check(days_left between 0 and 3650),
 revision uuid not null default gen_random_uuid()
);
create table public.admission_alerts(
 key text primary key, created_at timestamptz not null default now()
);
alter table public.admission_events enable row level security;
alter table public.renewal_settings enable row level security;
alter table public.admission_alerts enable row level security;
revoke all on public.admission_events,public.renewal_settings,public.admission_alerts from public,anon,authenticated;

-- Keep both parties and the original inquiry immutable on reply.
revoke update,insert on public.provider_inquiries from authenticated;
grant insert(provider_id,program_id,family_profile_id,subject,message,status),
 update(reply_message,replied_by_profile_id,replied_at,status) on public.provider_inquiries to authenticated;
create function public.inquiry_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.status<>'open' or not exists(select from public.providers where id=new.provider_id and status='active') or
     (new.program_id is not null and not exists(select from public.programs where id=new.program_id and provider_id=new.provider_id and status='published')) then raise exception 'Invalid inquiry';end if;
  insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
  select profile_id,'system','New family inquiry','收到家长咨询',new.subject,new.subject,'/provider/'||new.provider_id||'/students'
  from public.provider_memberships where provider_id=new.provider_id and status='active';
 elsif new.status='replied' and new.reply_message is distinct from old.reply_message then
  if new.replied_by_profile_id is distinct from auth.uid() or nullif(btrim(new.reply_message),'') is null then raise exception 'Invalid reply';end if;
  insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
  values(new.family_profile_id,'inquiry_replied','Provider replied','机构已回复',new.subject,new.subject,'/account/inquiries');
 end if;
 return new;
end $$;
create trigger inquiry_notice after insert or update of reply_message on public.provider_inquiries for each row execute function public.inquiry_notice();

create function public.admission_followup(p_org uuid,p_family uuid,p_revision text,p_note text,p_due text,p_closed boolean,p_slot text)
returns void language plpgsql security definer set search_path='' as $$
declare last_id uuid; slot_id uuid:=nullif(p_slot,'')::uuid; q record; trial boolean; timing text;
begin
 if public.location_is_member(p_org) is not true or not (
 exists(select from public.enrollments where provider_id=p_org and family_profile_id=p_family)
 or exists(select from public.provider_inquiries where provider_id=p_org and family_profile_id=p_family))
 then raise exception 'Not a provider contact' using errcode='42501';end if;
 perform pg_catalog.pg_advisory_xact_lock(hashtextextended(p_org::text||p_family::text,0));
 select id into last_id from public.admission_events where provider_id=p_org and family_id=p_family order by created_at desc limit 1;
 if coalesce(last_id::text,'') is distinct from p_revision then raise exception 'Refresh' using errcode='40001';end if;
 if (slot_id is null and nullif(btrim(p_note),'') is null) or (p_closed and (slot_id is not null or p_due<>'')) then raise exception 'Invalid follow-up'; end if;
 if slot_id is not null then
  select g.course_kind='trial' into strict trial from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs g on g.id=s.program_id
  where o.id=slot_id and g.provider_id=p_org and o.starts_at>now() for share of o;
  select * into strict q from public.enrollment_quote(slot_id);
  if q.unit_cents is distinct from 0 or q.remaining<1 then raise exception 'Slot unavailable';end if;
  timing:=to_char(q.starts_at at time zone q.timezone,'YYYY-MM-DD HH24:MI')||' '||q.timezone;
  insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
  values(p_family,'system',case when trial then 'Trial invitation' else 'Course invitation' end,case when trial then '试听邀请' else '正式课程邀请' end,
   left(concat_ws(' · ',q.provider_name,q.program_en,q.session_en,timing,'Confirm to reserve a place'),1000),
   left(concat_ws(' · ',q.provider_name,q.program_zh,q.session_zh,timing,'请确认报名，邀请不占名额'),1000),'/enroll/'||slot_id);
 end if;
 insert into public.admission_events(provider_id,family_id,actor,note,due,closed,slot)
 values(p_org,p_family,auth.uid(),btrim(p_note),nullif(p_due,'')::date,p_closed,slot_id);
end $$;

create function public.admission_board(p_org uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if public.location_is_member(p_org) is not true then raise exception 'Membership required' using errcode='42501';end if;
 return jsonb_build_object('owner',public.owns_booking_rules(p_org),'today',(now() at time zone 'America/Toronto')::date,
 'settings',(select to_jsonb(t)-'provider_id' from public.renewal_settings t where provider_id=p_org),
 'slots',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'trial',g.course_kind='trial','name',g.title_en,'zh',g.title_zh,
 'time',to_char(o.starts_at at time zone o.timezone,'YYYY-MM-DD HH24:MI')||' '||o.timezone,'place',q.place,'remaining',q.remaining,'session',s.title_en,'sessionZh',s.title_zh) order by o.starts_at)
 from public.programs g join public.sessions s on s.program_id=g.id join public.occurrences o on o.session_id=s.id cross join lateral public.enrollment_quote(o.id) q
 where g.provider_id=p_org and o.starts_at>now() and q.unit_cents=0 and q.remaining>0),'[]'::jsonb),
 'families',coalesce((select jsonb_agg(jsonb_build_object('id',f.id,
 'inquiries',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'subject',i.subject,'message',i.message,'reply',i.reply_message,'at',i.created_at) order by i.created_at desc) from public.provider_inquiries i where i.provider_id=p_org and i.family_profile_id=f.id),'[]'::jsonb),
 'events',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'note',a.note,'due',a.due,'closed',a.closed,'slot',a.slot,'at',a.created_at) order by a.created_at desc) from public.admission_events a where a.provider_id=p_org and a.family_id=f.id),'[]'::jsonb),
 'students',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.display_name,
 'lessons',(select jsonb_agg(jsonb_build_object('id',e.id,'course',g.title_en,'zh',g.title_zh,'trial',g.course_kind='trial','mark',a.mark,'status',case when o.status='cancelled' then 'cancelled' else e.status end,'time',o.starts_at,'booked',e.created_at,'campus',l.name,'slot',o.id) order by o.starts_at desc)
 from public.enrollments e join public.programs g on g.id=e.program_id join public.occurrences o on o.id=e.occurrence_id left join public.locations l on l.id=o.location_id left join public.lesson_attendance a on a.enrollment_id=e.id where e.child_id=c.id and e.provider_id=p_org and e.family_profile_id=f.id and e.quantity=1),
 'packs',coalesce((select jsonb_agg(jsonb_build_object('name',g.title_en,'zh',g.title_zh,'units',b.units,'used',u.used,'booked',u.booked,'frozen',b.frozen_at is not null,'expiry',b.expires_at,'days',floor(extract(epoch from b.expires_at-now())/86400))) from public.course_packs b join public.programs g on g.id=b.program_id cross join lateral public.course_usage(c.id,g.id) u where b.child_id=c.id and g.provider_id=p_org),'[]'::jsonb)))
 from public.family_children c where c.profile_id=f.id and exists(select from public.enrollments e where e.provider_id=p_org and e.family_profile_id=f.id and e.child_id=c.id and e.quantity=1)),'[]'::jsonb)))
 from (select family_profile_id id from public.provider_inquiries where provider_id=p_org union select family_profile_id from public.enrollments where provider_id=p_org) f),'[]'::jsonb));
end $$;

create function public.renewal_rules(p_org uuid,p_low text,p_days text,p_version text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.owns_booking_rules(p_org) then raise exception 'Owner required' using errcode='42501';end if;
 perform 1 from public.providers where id=p_org for update;
 if coalesce((select revision::text from public.renewal_settings where provider_id=p_org),'') is distinct from p_version then raise exception 'Refresh' using errcode='40001';end if;
 insert into public.renewal_settings(provider_id,low_units,days_left) values(p_org,nullif(p_low,'')::int,nullif(p_days,'')::int)
 on conflict(provider_id) do update set low_units=excluded.low_units,days_left=excluded.days_left,revision=gen_random_uuid();
end $$;

create function public.process_admission_alerts(p_pack uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare x record; reason text; en text; cn text;
begin
 for x in select b.pack_id,b.units-u.used remaining,b.expires_at,st.low_units,st.days_left,c.profile_id,c.display_name,g.title_en,g.title_zh,g.provider_id,
 coalesce((select id::text from public.pack_changes h where h.pack_id=b.pack_id and h.kind='renew' order by h.created_at desc limit 1),'first') cycle_id
 from public.course_packs b join public.programs g on g.id=b.program_id join public.providers v on v.id=g.provider_id
 join public.renewal_settings st on st.provider_id=g.provider_id join public.family_children c on c.id=b.child_id
 cross join lateral public.course_usage(b.child_id,b.program_id) u
 where (p_pack is null or b.pack_id=p_pack) and v.status='active' and b.frozen_at is null and (st.low_units is not null or st.days_left is not null)
 loop
  reason:=case when x.expires_at<=now() and x.days_left is not null then 'expired'
   when x.expires_at<=now() then null
   when x.expires_at<=now()+x.days_left*interval '24 hours' then 'expiry'
   when x.remaining<=x.low_units then 'low' end;
  if reason is null then continue;end if;
  insert into public.admission_alerts(key) values(x.pack_id::text||':'||x.cycle_id||':'||reason) on conflict do nothing;
  if not found then continue;end if;
  en:=case reason when 'low' then 'Low lesson balance' when 'expired' then 'Lesson pack expired' else 'Lesson pack expiring soon' end;
  cn:=case reason when 'low' then '剩余课时不足' when 'expired' then '课时包已到期' else '课时包即将到期' end;
  insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
  select dest.uid,'system',en,cn,
  left(concat_ws(' · ',x.display_name,x.title_en,x.remaining||' remaining',to_char(x.expires_at at time zone 'America/Toronto','YYYY-MM-DD HH24:MI')||' ET'),1000),
  left(concat_ws(' · ',x.display_name,x.title_zh,'剩余 '||x.remaining||' 课时',to_char(x.expires_at at time zone 'America/Toronto','YYYY-MM-DD HH24:MI')||' ET'),1000),dest.path
  from (select x.profile_id uid,'/account/family#balances' path union all
   select profile_id,'/provider/'||x.provider_id||'/students' from public.provider_memberships where provider_id=x.provider_id and status='active' and profile_id<>x.profile_id) dest;
 end loop;
 if p_pack is null then
  for x in select a.* from (select distinct on(provider_id,family_id) * from public.admission_events order by provider_id,family_id,created_at desc) a
    where not a.closed and a.due<=(now() at time zone 'America/Toronto')::date loop
   insert into public.admission_alerts(key) values('due:'||x.id) on conflict do nothing;
   if found then
    insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
    select profile_id,'system','Follow-up due','客户跟进到期','Family #'||left(x.family_id::text,8),'家庭 #'||left(x.family_id::text,8),'/provider/'||x.provider_id||'/students'
    from public.provider_memberships where provider_id=x.provider_id and status='active';
   end if;
  end loop;
 end if;
end $$;
create function public.attendance_renewal_alert() returns trigger language plpgsql security definer set search_path='' as $$
declare pack uuid;
begin
 select b.pack_id into pack from public.enrollments e join public.course_packs b using(child_id,program_id)
 where e.id=new.enrollment_id and (new.mark in ('present','late') or (new.mark='absent' and (e.booking_rules->>'charge_absent')::boolean));
 if pack is not null then perform public.process_admission_alerts(pack);end if;
 return new;
end $$;
create trigger attendance_renewal_alert after insert or update of mark on public.lesson_attendance for each row execute function public.attendance_renewal_alert();
revoke all on function public.inquiry_notice(),public.admission_followup(uuid,uuid,text,text,text,boolean,text),public.admission_board(uuid),public.renewal_rules(uuid,text,text,text),public.process_admission_alerts(uuid),public.attendance_renewal_alert() from public,anon,authenticated;
grant execute on function public.admission_followup(uuid,uuid,text,text,text,boolean,text),public.admission_board(uuid),public.renewal_rules(uuid,text,text,text) to authenticated;
create extension if not exists pg_cron;
select cron.schedule('elumi-admissions-hourly','7 * * * *','select public.process_admission_alerts()');
notify pgrst,'reload schema';
