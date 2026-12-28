-- Campus-only teaching access is separate from broad provider memberships.
alter table public.provider_invitations add column teacher_location_id uuid references public.locations(id) on delete restrict;
create index provider_invitation_teaching_idx on public.provider_invitations(accepted_by_profile_id,teacher_location_id) where status='accepted';
revoke insert,update on public.provider_invitations from authenticated;
grant insert(provider_id,email,role,token,invited_by_profile_id,teacher_location_id) on public.provider_invitations to authenticated;
drop policy provider_invitations_member_read on public.provider_invitations;
create policy provider_invitations_owner_read on public.provider_invitations for select to authenticated using (
 exists(select 1 from public.provider_memberships m where m.provider_id=provider_invitations.provider_id and m.profile_id=auth.uid() and m.role='owner' and m.status='active')
);
create function public.validate_team_invite() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.email:=lower(btrim(new.email));
 if new.role<>'staff' or new.invited_by_profile_id<>auth.uid() or new.email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 or not exists(select 1 from public.provider_memberships where provider_id=new.provider_id and profile_id=auth.uid() and role='owner' and status='active')
 then raise exception 'Invalid team invitation'; end if;
 perform 1 from public.providers where id=new.provider_id for update;
 if new.teacher_location_id is not null and not exists(select 1 from public.locations where id=new.teacher_location_id and provider_id=new.provider_id and status='active')
 then raise exception 'Invalid campus'; end if;
 if exists(select 1 from public.provider_memberships m join auth.users u on u.id=m.profile_id where m.provider_id=new.provider_id and m.status='active' and lower(u.email)=new.email)
 or exists(select 1 from public.provider_invitations i where i.provider_id=new.provider_id and lower(i.email)=new.email and i.status in ('pending','accepted')
 and (i.status='pending' and i.expires_at>now() or i.status='accepted' and i.teacher_location_id is not null)
 and (i.teacher_location_id is null or new.teacher_location_id is null or i.teacher_location_id=new.teacher_location_id))
 then raise exception 'Already invited or active'; end if;
 return new;
end $$;
revoke all on function public.validate_team_invite() from public,anon,authenticated;
create trigger validate_team_invite before insert on public.provider_invitations for each row execute function public.validate_team_invite();

create or replace function public.accept_provider_invitation(p_token text) returns uuid language plpgsql security definer set search_path='' as $$
declare i public.provider_invitations%rowtype; uid uuid:=auth.uid();
begin
 select * into i from public.provider_invitations where token=btrim(p_token) for update;
 if uid is null or i.id is null or i.status<>'pending' or i.expires_at<=now()
 or not exists(select 1 from auth.users where id=uid and lower(email)=lower(i.email) and email_confirmed_at is not null)
 or not exists(select 1 from public.provider_memberships where provider_id=i.provider_id and profile_id=i.invited_by_profile_id and status='active' and role='owner')
 then raise exception 'Invitation unavailable'; end if;
 perform 1 from public.providers where id=i.provider_id for update;
 if exists(select 1 from public.provider_memberships where provider_id=i.provider_id and profile_id=uid and status='active')
 then raise exception 'Already a member'; end if;
 if i.teacher_location_id is not null then
   if not exists(select 1 from public.locations where id=i.teacher_location_id and provider_id=i.provider_id and status='active') then raise exception 'Inactive campus'; end if;
 else
   if exists(select 1 from public.provider_invitations where provider_id=i.provider_id and accepted_by_profile_id=uid and teacher_location_id is not null and status='accepted')
   then raise exception 'Teaching access already active'; end if;
   insert into public.provider_memberships(provider_id,profile_id,role,status) values(i.provider_id,uid,'staff','active')
   on conflict(provider_id,profile_id) do update set role='staff',status='active' where provider_memberships.role='staff';
   if not found then raise exception 'Owner changes are not supported'; end if;
 end if;
 update public.provider_invitations set status='accepted',accepted_by_profile_id=uid where id=i.id;
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 values(uid,'invitation_sent','Team invitation accepted','已接受团队邀请','Your access is ready.','已开通访问权限。',case when i.teacher_location_id is null then '/provider/'||i.provider_id::text else '/provider/teaching' end);
 return i.provider_id;
end $$;

create function public.remove_team_access(p_provider uuid,p_invite uuid default null,p_member uuid default null) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.provider_memberships where provider_id=p_provider and profile_id=auth.uid() and role='owner' and status='active') then return false; end if;
 if p_member is not null and p_invite is null then
   update public.provider_memberships set status='inactive' where provider_id=p_provider and profile_id=p_member and role='staff' and status='active';
   if not found then return false; end if;
   update public.provider_invitations set status='revoked' where provider_id=p_provider and accepted_by_profile_id=p_member and status='accepted' and teacher_location_id is null;
   return true;
 elsif p_invite is not null and p_member is null then
   update public.provider_invitations set status='revoked' where provider_id=p_provider and id=p_invite and (status='pending' or (status='accepted' and teacher_location_id is not null));
   return found;
 end if;
 return false;
end $$;

create function public.my_teaching_schedule() returns table(provider_name text,campus_id uuid,campus text,course text,course_zh text,class_name text,class_zh text,starts_at timestamptz,ends_at timestamptz,timezone text,lesson_status text)
language sql stable security definer set search_path='' as $$
 select p.name,l.id,l.name,x.title_en,x.title_zh,x.session_en,x.session_zh,x.starts_at,x.ends_at,x.timezone,x.status
 from public.provider_invitations i join public.providers p on p.id=i.provider_id
 join public.locations l on l.provider_id=p.id and l.id=i.teacher_location_id and l.status='active'
 left join lateral (
   select g.title_en,g.title_zh,s.title_en session_en,s.title_zh session_zh,o.starts_at,o.ends_at,o.timezone,o.status::text
   from public.programs g join public.sessions s on s.program_id=g.id join public.occurrences o on o.session_id=s.id
   where g.provider_id=p.id and o.location_id=l.id and g.status='published' and s.status='published' and o.ends_at>=now()
 ) x on true
 where i.accepted_by_profile_id=auth.uid() and i.status='accepted'
 order by p.name,l.name,x.starts_at;
$$;
revoke all on function public.my_teaching_schedule(), public.remove_team_access(uuid,uuid,uuid), public.accept_provider_invitation(text) from public,anon,authenticated;
grant execute on function public.my_teaching_schedule(), public.remove_team_access(uuid,uuid,uuid), public.accept_provider_invitation(text) to authenticated;
