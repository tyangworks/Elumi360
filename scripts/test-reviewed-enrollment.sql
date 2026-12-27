-- Disposable local PostgreSQL only. Requires seed and two public signups.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  merchant uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  operator_id uuid;
  viewer uuid;
  program uuid;
  session_key uuid;
  slot uuid;
  q record; request_id uuid := gen_random_uuid(); paid public.enrollments;
  waived public.enrollments;
begin
  select id into strict operator_id from auth.users where email='rel14-1@example.org';
  select id into strict viewer from auth.users where email='rel14-2@example.org';
  insert into public.platform_role_assignments(profile_id,role) values(operator_id,'admin');
  insert into public.programs(provider_id,activity_category_id,slug,title_en,title_zh,status,price_cents)
    select merchant,id,'commission-test','Commission test','佣金测试','published',100000000
    from public.activity_categories limit 1 returning id into strict program;
  insert into public.sessions(program_id,slug,title_en,title_zh,status)
    values(program,'commission-test','Session','班次','published') returning id into session_key;
  insert into public.occurrences(session_id,starts_at,ends_at,timezone,status)
    values(session_key,now()+interval '2 days',now()+interval '3 days','UTC','scheduled') returning id into slot;
  insert into public.occurrence_inventory(occurrence_id,capacity) values(slot,100);
  perform set_config('request.jwt.claim.sub',viewer::text,true);
  set local role authenticated;
  select * into strict q from public.enrollment_quote(slot);
  assert q.remaining=100 and q.unit_cents=100000000;
  begin
    perform public.submit_reviewed_enrollment(request_id,slot,'',1,'',q.unit_cents,q.currency,q.starts_at,q.ends_at,false);
    raise exception 'Unexpected paid hold';
  exception when sqlstate 'P0002' then null;
  end;
  assert not exists(select 1 from public.enrollments where occurrence_id=slot);
  reset role;
  update public.programs set price_cents=0 where id=program;
  set local role authenticated;
  begin
    perform public.submit_reviewed_enrollment(request_id,slot,'',1,'',q.unit_cents,q.currency,q.starts_at,q.ends_at,false);
    raise exception 'Price changed without review' using errcode='22023';
  exception when sqlstate 'P0001' then null;
  end;
  paid:=public.submit_reviewed_enrollment(request_id,slot,'',2,'test',0,q.currency,q.starts_at,q.ends_at,false);
  assert paid.status='confirmed' and paid.subtotal_cents=0;
  waived:=public.submit_reviewed_enrollment(request_id,slot,'',2,'test',0,q.currency,q.starts_at,q.ends_at,false);
  assert waived.id=paid.id;
  assert (select remaining from public.enrollment_quote(slot))=98;
  reset role;
  update public.occurrence_inventory set capacity=2 where occurrence_id=slot;
  set local role authenticated;
  begin
    perform public.submit_reviewed_enrollment(gen_random_uuid(),slot,'',1,'',0,q.currency,q.starts_at,q.ends_at,false);
    raise exception 'Unexpected waitlist' using errcode='22023';
  exception when sqlstate 'P0001' then null;
  end;
  waived:=public.submit_reviewed_enrollment(gen_random_uuid(),slot,'',1,'',0,q.currency,q.starts_at,q.ends_at,true);
  assert waived.status='waitlisted';
  assert (select remaining from public.enrollment_quote(slot))=0;
  perform public.cancel_enrollment(paid.id);
  assert (select remaining from public.enrollment_quote(slot))=2;
  reset role;
  update public.occurrences set status='cancelled' where id=slot;
  assert not exists(select 1 from public.enrollment_quote(slot));
end $$;
rollback;
