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
  paid public.enrollments;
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
  assert public.resolve_commission_bps(merchant,current_date)=1000;
  assert not has_function_privilege('anon','public.admin_save_commission_rule(text,integer,integer,text,integer)','execute');
  assert not has_table_privilege('authenticated','public.commission_rules','update');
  perform set_config('request.jwt.claim.sub',viewer::text,true);
  set local role authenticated;
  assert not exists(select 1 from public.commission_rules);
  begin
    perform public.admin_save_commission_rule('global',0,0,'',1);
    raise exception 'Unauthorized write succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.provider_commission_bps(merchant);
    raise exception 'Unrelated provider visible';
  exception when insufficient_privilege then null;
  end;
  assert not has_function_privilege('authenticated','public.create_enrollment_hold(uuid,uuid,integer,text,text)','execute');
  -- Commission math tests use the private helper as its database owner.
  reset role;
  paid:=public.create_enrollment_hold(slot,null,20,null,'stripe_connect');
  assert paid.platform_fee_cents=200000000 and paid.provider_payout_cents=1800000000;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',operator_id::text,true);
  assert public.admin_save_commission_rule('global',1200,3,'2027-01-31',1);
  assert not public.admin_save_commission_rule('global',0,0,'',1);
  begin
    perform public.admin_save_commission_rule('global',5001,0,'',2);
    raise exception 'Excess rate accepted';
  exception when check_violation then null;
  end;
  assert public.admin_save_commission_rule(merchant::text,825,-1,'',0);
  assert not public.admin_save_commission_rule(merchant::text,0,0,'',0);
  reset role;
  assert public.resolve_commission_bps(merchant,'2027-01-30')=825;
  assert public.resolve_commission_bps(merchant,'2027-01-31')=0;
  assert public.resolve_commission_bps(merchant,'2027-04-29')=0;
  assert public.resolve_commission_bps(merchant,'2027-04-30')=825;
  assert public.resolve_commission_bps('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','2027-04-30')=1200;
  assert public.admin_save_commission_rule(merchant::text,-1,0,'',1);
  assert public.resolve_commission_bps(merchant,'2027-02-01')=1200;
  assert public.admin_save_commission_rule(merchant::text,-1,3,((now() at time zone 'UTC')::date)::text,2);
  assert public.provider_commission_bps(merchant)=0;
  perform set_config('request.jwt.claim.sub',viewer::text,true);
  set local role authenticated;
  reset role;
  waived:=public.create_enrollment_hold(slot,null,1,null,'stripe_connect');
  assert waived.platform_fee_cents=0 and waived.provider_payout_cents=100000000;
  assert (select platform_fee_cents from public.enrollments where id=paid.id)=200000000;
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',operator_id::text,true);
  assert public.admin_save_commission_rule(merchant::text,-1,-1,'',3);
  reset role;
  assert public.resolve_commission_bps(merchant,'2027-03-01')=0;
  assert public.resolve_commission_bps(merchant,'2027-04-30')=1200;
end $$;
rollback;
