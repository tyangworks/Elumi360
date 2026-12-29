create or replace function public.student_action_internal(p_id uuid,p_action text,p_token text,p_value text default '') returns void
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); e public.enrollments; o public.occurrences; x public.occurrences; r public.student_learning;
 m text; q record; b public.enrollments; en text; zh text;
begin
 select * into strict e from public.enrollments where id=p_id and quantity=1 and child_id is not null for update;
 select * into strict o from public.occurrences where id=e.occurrence_id for update;
 select * into r from public.student_learning where enrollment_id=e.id;
 select mark into m from public.lesson_attendance where enrollment_id=e.id;
 if u is null or p_action is null or p_action not in ('feedback','request','withdraw','approve','decline','transfer','makeup') then raise exception 'Denied' using errcode='42501'; end if;
 if p_action='feedback' then
   if not exists(select 1 from public.lesson_teaching t join public.provider_invitations i on i.id=t.invitation_id join public.locations l on l.id=i.teacher_location_id
   where t.occurrence_id=o.id and t.teacher_id=u and i.status='accepted' and i.accepted_by_profile_id=u and l.id=o.location_id and l.status='active' for share of i,t,l)
   then raise exception 'Not assigned' using errcode='42501'; end if;
 elsif p_action in ('approve','decline') then
   if public.location_is_member(e.provider_id) is not true then raise exception 'Not staff' using errcode='42501'; end if;
 elsif e.family_profile_id<>u then raise exception 'Not family' using errcode='42501'; end if;
 if p_token is distinct from concat(o.updated_at::text,'/',r.revision::text,'/',m) then raise exception 'Reload' using errcode='40001'; end if;
 r.state:=coalesce(r.state,'none');
 if p_action='feedback' then
   if e.status<>'confirmed' or o.status='cancelled' or coalesce(m,'') not in ('present','late') or nullif(btrim(p_value),'') is null or length(p_value)>1500 then raise exception 'Attendance required'; end if;
   r.feedback:=btrim(p_value); r.author:=u; en:='Lesson feedback available'; zh:='已收到课后反馈';
 else
   if e.subtotal_cents<>0 or coalesce(m,'unmarked')<>'unmarked' or r.feedback is not null then raise exception 'Not eligible'; end if;
   if p_action='makeup' then
     if e.status<>'cancelled' or r.state<>'approved' then raise exception 'Leave required'; end if;
   elsif e.status<>'confirmed' or o.status<>'scheduled' or (o.starts_at<=now() and p_action not in ('decline','withdraw')) then raise exception 'Lesson closed'; end if;
   if p_action in ('approve','decline','withdraw') and r.state<>'pending' then raise exception 'No request'; end if;
   if p_action in ('request','transfer') and r.state not in ('none','declined') then raise exception 'Pending'; end if;
   case p_action
   when 'request' then
    r.state:='pending';
    insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
    select profile_id,'system','Student leave request','学员请假申请','Review student leave','请在排班页面处理','/provider/'||e.provider_id||'/teaching#students'
    from public.provider_memberships where provider_id=e.provider_id and status='active';
   when 'withdraw' then r.state:='none';
   when 'approve' then
    perform public.cancel_enrollment_internal(e.id);
    r.state:='approved';
    if (e.booking_rules->>'allow_makeup')::boolean=false then
     en:='Leave approved without makeup'; zh:='请假已批准，本次不含补课';
    else
     en:='Leave approved · Choose a makeup lesson'; zh:='请假已批准，可选补课';
    end if;
   when 'decline' then r.state:='declined'; en:='Leave declined · Original booking retained'; zh:='请假未批准，保留原课次';
   else
    select f.* into strict x from public.occurrences f join public.sessions s on s.id=f.session_id where f.id=split_part(p_value,'|',1)::uuid and f.id<>o.id and s.program_id=e.program_id and f.starts_at>now() and f.updated_at::text=split_part(p_value,'|',2) for update of f;
    perform 1 from public.family_children where id=e.child_id for update;
    if exists(select 1 from public.enrollments d join public.occurrences z on z.id=d.occurrence_id where d.child_id=e.child_id and d.id<>e.id and d.status in ('confirmed','pending_payment','waitlisted') and z.status<>'cancelled' and z.starts_at<x.ends_at and x.starts_at<z.ends_at) then raise exception 'Conflict'; end if;
    select * into strict q from public.enrollment_quote(x.id);
    b:=public.submit_reviewed_enrollment(gen_random_uuid(),x.id,e.child_id::text,1,'',0,q.currency,x.starts_at,x.ends_at,false);
    if b.status<>'confirmed' then raise exception 'Not confirmed'; end if;
    if p_action='transfer' then perform public.cancel_enrollment(e.id); r.state:='transferred'; en:='Transfer confirmed'; zh:='转班成功';
    else r.state:='made_up'; en:='Makeup booked'; zh:='补课预约成功'; end if;
    r.replacement:=b.id;
   end case;
 end if;
 insert into public.student_learning(enrollment_id,state,replacement,feedback,author) values(e.id,r.state,r.replacement,r.feedback,r.author)
 on conflict(enrollment_id) do update set state=excluded.state,replacement=excluded.replacement,feedback=excluded.feedback,author=excluded.author,revision=gen_random_uuid();
 if en is not null then
 insert into public.notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href)
 select e.family_profile_id,'system',en,zh,g.title_en,coalesce(nullif(g.title_zh,''),g.title_en),'/account/family#students' from public.programs g where g.id=e.program_id;
 end if;
end $$;
