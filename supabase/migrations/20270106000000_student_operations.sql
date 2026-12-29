create table public.family_accounts (
 provider_id uuid references public.providers on delete cascade,
 family_id uuid references public.profiles on delete cascade,
 assignee uuid references public.profiles on delete set null,
 tags text[] not null default '{}',
 revision uuid not null default gen_random_uuid(),
 primary key(provider_id,family_id)
);
alter table public.family_accounts enable row level security;
revoke all on public.family_accounts from public,anon,authenticated;
create function public.route_family(p_org uuid,p_family uuid,p_assignee text,p_tags text,p_version text)
returns void language plpgsql security definer set search_path='' as $$
declare dest uuid:=nullif(p_assignee,'')::uuid; prior public.family_accounts; labels text[];
begin
 if not public.location_is_member(p_org) or not (
 exists(select from public.provider_inquiries where provider_id=p_org and family_profile_id=p_family)
 or exists(select from public.enrollments where provider_id=p_org and family_profile_id=p_family))
 then raise exception 'Not authorized' using errcode='42501';end if;
 perform pg_catalog.pg_advisory_xact_lock(hashtextextended(p_org::text||p_family::text,0));
 select * into prior from public.family_accounts where provider_id=p_org and family_id=p_family;
 if coalesce(prior.revision::text,'') is distinct from p_version then raise exception 'Refresh' using errcode='40001';end if;
 if dest is distinct from prior.assignee and not public.owns_booking_rules(p_org) then raise exception 'Owner required' using errcode='42501';end if;
 if dest is not null then
 perform 1 from public.provider_memberships where provider_id=p_org and profile_id=dest and status='active' for share;
 if not found then raise exception 'Inactive member';end if;
 end if;
 if length(p_tags)>500 then raise exception 'Too long';end if;
 labels:=array(select distinct btrim(x) from regexp_split_to_table(p_tags,'[,，]') x where btrim(x)<>'' order by 1);
 if cardinality(labels)>12 or exists(select from unnest(labels) t where length(t)>32) then raise exception 'Invalid tags';end if;
 insert into public.family_accounts(provider_id,family_id,assignee,tags) values(p_org,p_family,dest,labels)
 on conflict(provider_id,family_id) do update set assignee=dest,tags=labels,revision=gen_random_uuid();
 if dest is not null and dest is distinct from prior.assignee then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 values(dest,'system','New family assigned','新的跟进任务','Family #'||left(p_family::text,8),'家庭 #'||left(p_family::text,8),'/provider/'||p_org||'/students#family-'||p_family);
 end if;
end $$;
-- The existing board remains the single source for per-family enrollment visibility.
alter function public.admission_board(uuid) rename to admission_base;
revoke all on function public.admission_base(uuid) from public,anon,authenticated;
create function public.admission_board(p_org uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb:=public.admission_base(p_org);
begin
 return base||jsonb_build_object('me',auth.uid(),
 'members',array(select jsonb_build_object('id',m.profile_id,'role',m.role,'name',nullif(btrim(p.display_name),'')) from public.provider_memberships m join public.profiles p on p.id=m.profile_id where m.provider_id=p_org and m.status='active' order by m.created_at),
 'accounts',coalesce((select jsonb_object_agg(a.family_id,jsonb_build_object('agent',m.profile_id,'tags',a.tags,'revision',a.revision)) from public.family_accounts a left join public.provider_memberships m on m.provider_id=a.provider_id and m.profile_id=a.assignee and m.status='active' where a.provider_id=p_org),'{}'::jsonb),
 'records',coalesce((select jsonb_object_agg(e.id,jsonb_build_object('state',r.state,'feedback',r.feedback,'pack',b.pack_id))
 from public.enrollments e left join public.student_learning r on r.enrollment_id=e.id left join public.course_packs b on b.child_id=e.child_id and b.program_id=e.program_id
 where e.provider_id=p_org and e.child_id is not null and e.quantity=1),'{}'::jsonb),
 'renewals',array(select jsonb_build_object('pack',b.pack_id,'child',b.child_id,'name',g.title_en,'zh',g.title_zh,'at',h.created_at,'added',h.added) from public.pack_changes h join public.course_packs b using(pack_id) join public.programs g on g.id=b.program_id where g.provider_id=p_org and h.kind='renew' order by h.created_at desc));
end $$;

alter function public.student_board(text,uuid) rename to student_board_terms;
revoke all on function public.student_board_terms(text,uuid) from public,anon,authenticated;
create function public.student_board(p_mode text,p_provider uuid default null) returns setof jsonb language sql stable security definer set search_path='' as $$
 select x.item||jsonb_build_object('trial',g.course_kind='trial')
 from public.student_board_terms(p_mode,p_provider) with ordinality x(item,seq)
 join public.enrollments e on e.id=(x.item->>'id')::uuid join public.programs g on g.id=e.program_id order by x.seq
$$;
-- Clear routing on access removal, including later rejoining the same organization.
create function public.clear_routing() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.family_accounts set assignee=null,revision=gen_random_uuid() where provider_id=old.provider_id and assignee=old.profile_id;
 return null;
end $$;
create trigger clear_routing after update of status on public.provider_memberships for each row when (new.status<>'active') execute function public.clear_routing();
create trigger remove_routing after delete on public.provider_memberships for each row execute function public.clear_routing();
revoke all on function public.clear_routing(),public.route_family(uuid,uuid,text,text,text),public.student_board(text,uuid),public.admission_board(uuid) from public,anon,authenticated;
grant execute on function public.route_family(uuid,uuid,text,text,text),public.student_board(text,uuid),public.admission_board(uuid) to authenticated;
