create table public.provider_booking_rules(
 provider_id uuid primary key references public.providers on delete cascade,
 allow_leave boolean not null default true,
 leave_hours int not null default 0 check(leave_hours between 0 and 8760),
 allow_makeup boolean not null default true,
 makeup_days int check(makeup_days between 1 and 3650),
 charge_absent boolean not null default false,
 allow_cancel boolean not null default true,
 cancel_hours int check(cancel_hours between 0 and 8760),
 validity_days int check(validity_days between 1 and 3650),
 revision uuid not null default gen_random_uuid()
);
alter table public.provider_booking_rules enable row level security;
alter table public.enrollments add column booking_rules jsonb not null default '{}';
alter table public.course_packs add column pack_id uuid not null default gen_random_uuid() unique,
 add column expires_at timestamptz, add column frozen_at timestamptz,
 add column revision uuid not null default gen_random_uuid();
create table public.pack_changes(
 id uuid primary key default gen_random_uuid(),pack_id uuid not null references public.course_packs(pack_id) on delete cascade,
 actor uuid references public.profiles on delete set null, kind text not null,added int not null,
 before_expiry timestamptz,after_expiry timestamptz,created_at timestamptz not null default now()
);
create index pack_changes_recent on public.pack_changes(pack_id,created_at desc);
alter table public.pack_changes enable row level security;
revoke all on public.provider_booking_rules,public.pack_changes from public,anon,authenticated;

create function public.owns_booking_rules(p_org uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from public.provider_memberships where provider_id=p_org and profile_id=auth.uid() and role='owner' and status='active')
$$;
create function public.read_booking_rules(p_org uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce((select to_jsonb(r)-'provider_id' from public.provider_booking_rules r where provider_id=p_org),'{}'::jsonb)
$$;
create function public.booking_settings(p_org uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select case when public.owns_booking_rules(p_org) then public.read_booking_rules(p_org) end
$$;
create function public.save_booking_rules(p_org uuid,p_rules jsonb,p_token text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.owns_booking_rules(p_org) then raise exception 'Owner required' using errcode='42501'; end if;
 perform 1 from public.providers where id=p_org for update;
 if coalesce(public.read_booking_rules(p_org)->>'revision','') is distinct from p_token then raise exception 'Refresh' using errcode='40001';end if;
 insert into public.provider_booking_rules(provider_id,allow_leave,leave_hours,allow_makeup,makeup_days,charge_absent,allow_cancel,cancel_hours,validity_days)
 values(p_org,(p_rules->>'allow_leave')::boolean,(p_rules->>'leave_hours')::int,(p_rules->>'allow_makeup')::boolean,(p_rules->>'makeup_days')::int,
 (p_rules->>'charge_absent')::boolean,(p_rules->>'allow_cancel')::boolean,(p_rules->>'cancel_hours')::int,(p_rules->>'validity_days')::int)
 on conflict(provider_id) do update set allow_leave=excluded.allow_leave,leave_hours=excluded.leave_hours,allow_makeup=excluded.allow_makeup,
 makeup_days=excluded.makeup_days,charge_absent=excluded.charge_absent,allow_cancel=excluded.allow_cancel,cancel_hours=excluded.cancel_hours,
 validity_days=excluded.validity_days,revision=gen_random_uuid();
end $$;

create or replace function public.course_usage(p_child uuid,p_program uuid)
returns table(used int,booked int) language sql stable set search_path='' as $$
 select count(*) filter(where a.mark in ('late','present') or (a.mark='absent' and (e.booking_rules->>'charge_absent')::boolean))::int,
 count(*) filter(where e.status='confirmed' and o.status<>'cancelled' and coalesce(a.mark,'unmarked')='unmarked')::int
 from public.enrollments e join public.occurrences o on o.id=e.occurrence_id
 left join public.lesson_attendance a on a.enrollment_id=e.id
 where e.child_id=p_child and e.program_id=p_program and e.quantity=1
$$;
create or replace function public.reserve_course_unit() returns trigger language plpgsql security definer set search_path='' as $$
declare k text; n int; days int; b public.course_packs; start_time timestamptz;
begin
 if tg_op='INSERT' then new.booking_rules:=public.read_booking_rules(new.provider_id);end if;
 select course_kind,pack_size into k,n from public.programs where id=new.program_id for share;
 if k='pack' then
  if new.child_id is null or new.quantity<>1 then raise exception 'Select a child' using errcode='22023';end if;
  if new.status='confirmed' and (tg_op='INSERT' or old.status<>'confirmed') then
   days:=(new.booking_rules->>'validity_days')::int;
   insert into public.course_packs(child_id,program_id,units,expires_at) values(new.child_id,new.program_id,n,now()+days*interval '24 hours') on conflict do nothing;
   select * into strict b from public.course_packs where child_id=new.child_id and program_id=new.program_id for update;
   select starts_at into start_time from public.occurrences where id=new.occurrence_id;
   if b.frozen_at is not null then raise exception 'Frozen' using errcode='P0023';end if;
   if b.expires_at<=greatest(start_time,now()) then raise exception 'Outside validity' using errcode='P0024';end if;
  end if;
 end if;
 return new;
end $$;

create function public.manage_course_pack(p_pack uuid,p_action text,p_units int,p_days int,p_token uuid)
returns void language plpgsql security definer set search_path='' as $$
declare b public.course_packs; expiry timestamptz; paused timestamptz; delta int:=0; org uuid; recipient uuid; title text; cn text;
begin
 select g.provider_id,c.profile_id into org,recipient from public.course_packs p join public.programs g on g.id=p.program_id join public.family_children c on c.id=p.child_id where p.pack_id=p_pack;
 if not public.owns_booking_rules(org) then raise exception 'Owner required' using errcode='42501';end if;
 select * into strict b from public.course_packs where pack_id=p_pack for update;
 if b.revision is distinct from p_token then raise exception 'Refresh' using errcode='40001';end if;
 expiry:=b.expires_at; paused:=b.frozen_at;
 if p_units is null or p_days is null or p_units not between 0 and 100000 or p_days not between 0 and 3650 then raise exception 'Invalid amount';end if;
 if paused is not null and p_action<>'resume' then raise exception 'Resume first';end if;
 case p_action
 when 'renew' then
  if p_units=0 or (expiry<=now() and p_days=0) then raise exception 'Renewal requires active validity';end if;
  delta:=p_units;title:='Pack renewed';cn:='课时包已续包';
  if p_days>0 and expiry is not null then expiry:=greatest(expiry,now())+p_days*interval '24 hours';end if;
 when 'gift' then
  if expiry<=now() or p_units=0 or p_days<>0 then raise exception 'Invalid gift';end if;
  delta:=p_units;title:='Bonus lessons added';cn:='已赠送课时';
 when 'extend' then
  if expiry is null or p_days=0 or p_units<>0 then raise exception 'Invalid extension';end if;
  expiry:=greatest(expiry,now())+p_days*interval '24 hours';title:='Pack extended';cn:='课时包已延期';
 when 'freeze' then
  if expiry<=now() or p_days<>0 or p_units<>0 then raise exception 'Cannot freeze';end if;
  paused:=now();title:='Pack frozen';cn:='课时包已冻结';
 when 'resume' then
  if paused is null or p_days<>0 or p_units<>0 then raise exception 'Not frozen';end if;
  expiry:=expiry+(now()-paused);paused:=null;title:='Pack resumed';cn:='课时包已解冻';
 else raise exception 'Invalid operation';end case;
 update public.course_packs set units=units+delta,expires_at=expiry,frozen_at=paused,revision=gen_random_uuid() where pack_id=p_pack;
 insert into public.pack_changes(pack_id,actor,kind,added,before_expiry,after_expiry) values(p_pack,auth.uid(),p_action,delta,b.expires_at,expiry);
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select recipient,'system',title,cn,left(title_en||case when delta>0 then ' · +'||delta else '' end,1000),left(coalesce(title_zh,title_en)||case when delta>0 then ' · +'||delta else '' end,1000),'/account/family#balances' from public.programs where id=b.program_id;
end $$;

create function public.pack_overview(p_org uuid default null) returns setof jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',b.pack_id,'child',c.display_name,'course',g.title_en,'zh',g.title_zh,'provider',v.name,'kind',g.course_kind,
 'units',b.units,'used',a.used,'booked',a.booked,'expires',b.expires_at,'frozen',b.frozen_at,'expired',coalesce(b.expires_at<=now(),false) and b.frozen_at is null,
 'token',case when p_org is not null and public.owns_booking_rules(p_org) then b.revision end,
 'history',coalesce((select jsonb_agg(jsonb_build_object('kind',h.kind,'units',h.added,'at',h.created_at,'expires',h.after_expiry) order by h.created_at desc)
 from public.pack_changes h where h.pack_id=b.pack_id),'[]'::jsonb))
 from (select distinct child_id,program_id from public.enrollments where child_id is not null and quantity=1 and
 ((p_org is null and family_profile_id=auth.uid()) or (provider_id=p_org and public.location_is_member(p_org)))) e
 join public.family_children c on c.id=e.child_id join public.programs g on g.id=e.program_id join public.providers v on v.id=g.provider_id
 left join public.course_packs b using(child_id,program_id) cross join lateral public.course_usage(c.id,g.id) a
 order by c.display_name,g.title_en
$$;
create function public.booking_terms(p_slot uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.read_booking_rules(g.provider_id) from public.occurrences o join public.sessions s on s.id=o.session_id join public.programs g on g.id=s.program_id
 where o.id=p_slot and exists(select from public.enrollment_quote(o.id))
$$;
-- Existing enrollment paths (including series) all use the same BEFORE trigger.
alter function public.cancel_enrollment(uuid) rename to cancel_enrollment_internal;
create function public.cancel_enrollment(p_enrollment_id uuid) returns public.enrollments
language plpgsql security definer set search_path='' as $$
declare e public.enrollments; start_time timestamptz;
begin
 select * into strict e from public.enrollments where id=p_enrollment_id for update;
 if e.family_profile_id=auth.uid() and e.status='confirmed' then
  select starts_at into start_time from public.occurrences where id=e.occurrence_id;
  if (e.booking_rules->>'allow_cancel')::boolean=false or now()>=start_time-(e.booking_rules->>'cancel_hours')::int*interval '1 hour'
    or exists(select from public.lesson_attendance where enrollment_id=e.id and mark<>'unmarked') then
   raise exception 'Cancellation unavailable' using errcode='P0025';
  end if;
 end if;
 return public.cancel_enrollment_internal(p_enrollment_id);
end $$;

alter function public.student_action(uuid,text,text,text) rename to student_action_internal;
create function public.student_action(p_id uuid,p_action text,p_token text,p_value text default '') returns void
language plpgsql security definer set search_path='' as $$
declare e public.enrollments; o public.occurrences; r jsonb; target_time timestamptz;
begin
 if p_action in ('request','transfer','makeup','approve') then
  select * into strict e from public.enrollments where id=p_id for update;
  if (p_action='approve' and public.location_is_member(e.provider_id) is not true) or (p_action<>'approve' and e.family_profile_id is distinct from auth.uid()) then raise exception 'Denied' using errcode='42501';end if;
  r:=e.booking_rules;
  select * into strict o from public.occurrences where id=e.occurrence_id for update;
  if p_action='request' and ((r->>'allow_leave')::boolean=false or now()>=o.starts_at-coalesce((r->>'leave_hours')::int,0)*interval '1 hour') then raise exception 'Outside leave window' using errcode='P0025';end if;
  if p_action='makeup' then
   select starts_at into strict target_time from public.occurrences where id=split_part(p_value,'|',1)::uuid;
   if (r->>'allow_makeup')::boolean=false or target_time>o.ends_at+(r->>'makeup_days')::int*interval '24 hours' then raise exception 'Outside makeup window' using errcode='P0025';end if;
  end if;
 end if;
 perform public.student_action_internal(p_id,p_action,p_token,p_value);
end $$;

alter function public.student_board(text,uuid) rename to student_board_internal;
create function public.student_board(p_mode text,p_provider uuid default null) returns setof jsonb
language sql stable security definer set search_path='' as $$
 select x || jsonb_build_object(
 'rules',e.booking_rules,
 'canLeave',coalesce((e.booking_rules->>'allow_leave')::boolean,true) and now()<o.starts_at-coalesce((e.booking_rules->>'leave_hours')::int,0)*interval '1 hour',
 'canMove',coalesce((e.booking_rules->>'allow_cancel')::boolean,true) and coalesce(now()<o.starts_at-(e.booking_rules->>'cancel_hours')::int*interval '1 hour',true),
 'canMakeup',coalesce((e.booking_rules->>'allow_makeup')::boolean,true) and coalesce(now()<o.ends_at+(e.booking_rules->>'makeup_days')::int*interval '24 hours',true),
 'options',coalesce((select jsonb_agg(y order by z.starts_at) from jsonb_array_elements(x->'options') y join public.occurrences z on z.id=(y->>'id')::uuid
 where (x->>'state'<>'approved' or coalesce(z.starts_at<=o.ends_at+(e.booking_rules->>'makeup_days')::int*interval '24 hours',true))
 and b.frozen_at is null and (b.expires_at is null or z.starts_at<b.expires_at)),'[]'::jsonb))
 from public.student_board_internal(p_mode,p_provider) x join public.enrollments e on e.id=(x->>'id')::uuid join public.occurrences o on o.id=e.occurrence_id
 left join public.course_packs b on b.child_id=e.child_id and b.program_id=e.program_id
 order by (x->>'state'='pending') desc,o.starts_at desc
$$;
revoke all on function public.owns_booking_rules(uuid),public.read_booking_rules(uuid),public.cancel_enrollment_internal(uuid),public.student_action_internal(uuid,text,text,text),public.student_board_internal(text,uuid) from public,anon,authenticated;
revoke all on function public.booking_settings(uuid),public.save_booking_rules(uuid,jsonb,text),public.manage_course_pack(uuid,text,int,int,uuid),public.pack_overview(uuid),public.booking_terms(uuid),public.cancel_enrollment(uuid),public.student_action(uuid,text,text,text),public.student_board(text,uuid) from public,anon,authenticated;
grant execute on function public.booking_settings(uuid),public.save_booking_rules(uuid,jsonb,text),public.manage_course_pack(uuid,text,int,int,uuid),public.pack_overview(uuid),public.booking_terms(uuid),public.cancel_enrollment(uuid),public.student_action(uuid,text,text,text),public.student_board(text,uuid) to authenticated;
notify pgrst,'reload schema';
