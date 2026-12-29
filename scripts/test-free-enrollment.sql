-- Isolated journey DB only, after scripts/test-merchant-journey.mjs. No committed edits.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
  course public.programs;
  owner_id uuid;
  outsider_id uuid;
  stamp timestamptz;
begin
  select * into strict course from public.programs where title_en='Music Lab' and provider_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  -- The journey now prices the main program. Exercise the legacy free toggle on a separate free offering.
  insert into public.programs(provider_id,activity_category_id,slug,title_en,title_zh,price_cents,updated_at)
  values(course.provider_id,course.activity_category_id,'free-'||gen_random_uuid()::text,'Free trial','免费体验',0,now()-interval '1 day')
  returning * into course;
  select id into strict owner_id from auth.users where email='mer-check-claim@example.org';
  select id into strict outsider_id from auth.users where email='mer-check-new@example.org';
  assert not has_function_privilege('anon','public.provider_set_free_enrollment(uuid,uuid,timestamptz,boolean)','execute');
  perform set_config('request.jwt.claim.sub',outsider_id::text,true);
  set local role authenticated;
  begin
    perform public.provider_set_free_enrollment(course.id,course.provider_id,course.updated_at,false);
    raise exception 'unrelated account permitted';
  exception when insufficient_privilege then null;
  end;
  assert not exists(select 1 from public.enrollments where provider_id=course.provider_id);
  assert not exists(select 1 from public.provider_list_programs(course.provider_id));
  assert not exists(select 1 from public.provider_claim_evidence where claimant_profile_id=owner_id);
  reset role;
  update public.provider_memberships set status='inactive' where provider_id=course.provider_id and profile_id=owner_id;
  assert found;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  set local role authenticated;
  assert not exists(select 1 from public.enrollments where provider_id=course.provider_id);
  assert not exists(select 1 from public.provider_list_programs(course.provider_id));
  begin
    perform public.provider_set_free_enrollment(course.id,course.provider_id,course.updated_at,false);
    raise exception 'inactive member permitted';
  exception when insufficient_privilege then null;
  end;
  reset role;
  update public.provider_memberships set status='active' where provider_id=course.provider_id and profile_id=owner_id;
  set local role authenticated;
  assert exists(select 1 from public.provider_list_programs(course.provider_id));
  assert exists(select 1 from public.enrollments where provider_id=course.provider_id);
  perform public.provider_set_free_enrollment(course.id,course.provider_id,course.updated_at,false);
  begin
    perform public.provider_set_free_enrollment(course.id,course.provider_id,course.updated_at,true);
    raise exception 'stale version permitted';
  exception when serialization_failure then null;
  end;
  reset role;
  assert (select price_cents is null from public.programs where id=course.id);
  update public.programs set price_cents=2000 where id=course.id returning updated_at into stamp;
  set local role authenticated;
  begin
    perform public.provider_set_free_enrollment(course.id,course.provider_id,stamp,true);
    raise exception 'paid course overwritten';
  exception when serialization_failure then null;
  end;
  reset role;
  assert (select price_cents=2000 from public.programs where id=course.id);
end $$;
rollback;
