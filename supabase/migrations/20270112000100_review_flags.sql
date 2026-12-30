create or replace function public.campus_review(p_student uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.campus_students; boss boolean;
begin
 select * into strict r from public.campus_students where id=p_student and public.allowed_campus(campus)=org;
 boss:=public.owns_booking_rules(r.org);
 return jsonb_build_object('version',r.revision,'balance',r.credits,
 'ledger',(select coalesce(sum(delta),0) from public.campus_log where student=r.id),
 'requests',array(select jsonb_build_object('id',x.id,'state',case when decision='pending' and x.revision<>r.revision then 'stale' else decision end,
 'reason',x.reason,'delta',x.delta,'before',x.before_units,'at',x.created_at,'mine',x.requested=auth.uid(),
 'mayApprove',x.requested is not null and x.requested<>auth.uid() and (boss or public.is_campus_owner(r.org,x.requested)))
 from public.credit_reviews x where x.student=r.id and x.campus=r.campus order by x.created_at desc limit 20),
 'matches',case when boss then array(select jsonb_build_object('person',s.person,'code',s.code,'label',min(s.label),'classes',count(*),
 'linked',a.child is not null or coalesce(a.expires>now(),false),'version',a.version,'credits',sum(s.credits))
 from public.campus_students s join public.campus_people a on a.id=s.person
 where s.org=r.org and s.person<>r.person and lower(btrim(s.label))=lower(btrim(r.label))
 group by s.person,s.code,a.id order by s.code limit 30) else array[]::jsonb[] end,
 'links',case when boss then array(select jsonb_build_object('id',x.id,'code',a.code,'count',cardinality(x.registrations))
 from public.identity_links x join public.campus_people a on a.id=x.secondary where x.main=r.person and x.reversed_at is null) else array[]::jsonb[] end);
end $$;
