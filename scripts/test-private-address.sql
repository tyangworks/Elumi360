-- Isolated merchant journey database only. Requires two synthetic accounts.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts=on;
do $$
declare
  first_user uuid;
  other_user uuid;
  affected integer;
begin
  select id into strict first_user from auth.users where email='mer-check-new@example.org';
  select id into strict other_user from auth.users where email='mer-check-claim@example.org';
  assert not has_column_privilege('anon','public.profiles','address_line1','SELECT');
  perform set_config('request.jwt.claim.sub',first_user::text,true);
  set local role authenticated;
  update public.profiles set address_line1='Temporary address' where id=first_user;
  assert found;
  assert (select address_line1 from public.profiles where id=first_user)='Temporary address';
  assert not exists(select id from public.profiles where id=other_user);
  update public.profiles set address_line1='Blocked' where id=other_user;
  get diagnostics affected = row_count;
  assert affected=0;
  update public.profiles set address_line1=null where id=first_user;
  assert found;
end
$$;
rollback;
