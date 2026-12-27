-- NULL provider denotes the platform. Each provider override inherits independently.
create table public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references public.providers(id) on delete cascade,
  fee_bps integer check (fee_bps between 0 and 5000),
  trial_start date,
  trial_months integer check (trial_months >= 0),
  revision integer not null default 1,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique nulls not distinct (provider_id),
  check (provider_id is not null or (fee_bps is not null and trial_months is not null)),
  check ((coalesce(trial_months,0) > 0) = (trial_start is not null)),
  check (trial_start is null or trial_start + make_interval(months => trial_months) > trial_start)
);
alter table public.commission_rules enable row level security;
revoke all on public.commission_rules from public, anon, authenticated;
grant select on public.commission_rules to authenticated;
create policy commission_admin_read on public.commission_rules for select to authenticated
  using (public.has_platform_role('admin'));

insert into public.commission_rules (fee_bps,trial_months) values (1000,0);
-- Preserve pre-existing nonstandard rates. Standard 10% accounts follow the platform.
insert into public.commission_rules (provider_id,fee_bps)
select provider_id,platform_fee_bps from public.provider_payment_accounts where platform_fee_bps <> 1000;

create function public.admin_save_commission_rule(
  p_provider text, p_bps integer, p_months integer, p_start text, p_revision integer
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  target uuid := nullif(p_provider,'global')::uuid;
  actor uuid := auth.uid();
begin
  if actor is null or not public.has_platform_role('admin') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  if p_provider is null or p_bps is null or p_months is null or p_start is null
    or p_revision is null or p_revision < 0 or p_bps < -1 or p_months < -1 then
    raise exception 'Invalid commission rule' using errcode='22023';
  end if;
  -- -1 means inherit. Revision zero is create-only, including concurrent first edits.
  if p_revision = 0 then
    insert into public.commission_rules(provider_id,fee_bps,trial_months,trial_start,updated_by)
      values(target,nullif(p_bps,-1),nullif(p_months,-1),nullif(p_start,'')::date,actor)
      on conflict(provider_id) do nothing;
  else
    update public.commission_rules set fee_bps=nullif(p_bps,-1),
      trial_months=nullif(p_months,-1),trial_start=nullif(p_start,'')::date,
      updated_by=actor,updated_at=now(),revision=revision+1
    where provider_id is not distinct from target and revision=p_revision;
  end if;
  return found;
end;
$$;
revoke all on function public.admin_save_commission_rule(text,integer,integer,text,integer) from public,anon,authenticated;
grant execute on function public.admin_save_commission_rule(text,integer,integer,text,integer) to authenticated;

-- Internal only. Use a single snapshot for both levels, including an explicit 0-month opt-out.
create function public.resolve_commission_bps(p_provider uuid,p_day date)
returns integer language sql stable security invoker set search_path = '' as $$
  with chosen as (
    select coalesce(o.fee_bps,g.fee_bps) as rate,
      case when o.trial_months is null then g.trial_start else o.trial_start end as starts,
      coalesce(o.trial_months,g.trial_months) as months
    from public.commission_rules g left join public.commission_rules o on o.provider_id=p_provider
    where g.provider_id is null
  )
  select case when p_day >= starts and p_day < starts + pg_catalog.make_interval(months => months)
    then 0 else rate end from chosen
$$;
revoke all on function public.resolve_commission_bps(uuid,date) from public,anon,authenticated;

create function public.provider_commission_bps(p_provider uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coalesce(public.location_is_member(p_provider) or public.has_platform_role('admin'),false) then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  return public.resolve_commission_bps(p_provider,(now() at time zone 'UTC')::date);
end;
$$;
revoke all on function public.provider_commission_bps(uuid) from public,anon,authenticated;
grant execute on function public.provider_commission_bps(uuid) to authenticated;

create or replace function public.create_enrollment_hold(
  p_occurrence_id uuid,
  p_child_id uuid default null,
  p_quantity integer default 1,
  p_notes text default null,
  p_payment_mode text default 'mock'
)
returns public.enrollments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_provider_id uuid;
  v_program_id uuid;
  v_session_id uuid;
  v_unit_price integer;
  v_currency text;
  v_fee_bps integer;
  v_subtotal integer;
  v_fee integer;
  v_payout integer;
  v_effective_mode text;
  v_status text;
  v_inventory public.occurrence_inventory%rowtype;
  v_remaining integer;
  v_enrollment public.enrollments%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 20 then
    raise exception 'Invalid enrollment quantity.' using errcode = '22023';
  end if;

  if p_child_id is not null and not exists (
    select 1 from public.family_children c
    where c.id = p_child_id and c.profile_id = v_user_id
  ) then
    raise exception 'Child profile not found.' using errcode = '42501';
  end if;

  select
    p.provider_id,
    p.id,
    s.id,
    coalesce(s.price_cents, p.price_cents, 0),
    coalesce(s.currency, p.currency, 'CAD')
  into
    v_provider_id,
    v_program_id,
    v_session_id,
    v_unit_price,
    v_currency
  from public.occurrences o
  join public.sessions s on s.id = o.session_id
  join public.programs p on p.id = s.program_id
  join public.providers pr on pr.id = p.provider_id
  where o.id = p_occurrence_id
    and o.status = 'scheduled'::public.occurrence_status
    and s.status = 'published'::public.session_status
    and p.status = 'published'::public.program_status
    and pr.status = 'active'::public.provider_status;

  if v_provider_id is null then
    raise exception 'Occurrence is not open for enrollment.' using errcode = '22023';
  end if;

  v_fee_bps := public.resolve_commission_bps(v_provider_id, (now() at time zone 'UTC')::date);

  v_subtotal := v_unit_price * p_quantity;
  v_fee := (v_subtotal::bigint * v_fee_bps) / 10000;
  v_payout := v_subtotal - v_fee;

  if v_subtotal = 0 then
    v_effective_mode := 'free';
  elsif p_payment_mode in ('mock', 'stripe_connect') then
    v_effective_mode := p_payment_mode;
  else
    v_effective_mode := 'mock';
  end if;

  select * into v_inventory
  from public.occurrence_inventory i
  where i.occurrence_id = p_occurrence_id
  for update;

  if v_inventory.id is not null then
    v_remaining := v_inventory.capacity
      - v_inventory.held_count
      - v_inventory.reserved_count
      - v_inventory.confirmed_count;
    if v_remaining >= p_quantity then
      if v_effective_mode = 'free' then
        update public.occurrence_inventory
        set confirmed_count = confirmed_count + p_quantity
        where id = v_inventory.id;
        v_status := 'confirmed';
      else
        update public.occurrence_inventory
        set held_count = held_count + p_quantity
        where id = v_inventory.id;
        v_status := 'pending_payment';
      end if;
    else
      v_status := 'waitlisted';
    end if;
  else
    v_status := case when v_effective_mode = 'free' then 'confirmed' else 'pending_payment' end;
  end if;

  insert into public.enrollments (
    family_profile_id,
    child_id,
    provider_id,
    program_id,
    session_id,
    occurrence_id,
    status,
    quantity,
    unit_price_cents,
    subtotal_cents,
    platform_fee_cents,
    provider_payout_cents,
    currency,
    payment_mode,
    notes,
    confirmed_at
  ) values (
    v_user_id,
    p_child_id,
    v_provider_id,
    v_program_id,
    v_session_id,
    p_occurrence_id,
    v_status,
    p_quantity,
    v_unit_price,
    v_subtotal,
    v_fee,
    v_payout,
    v_currency,
    v_effective_mode,
    nullif(pg_catalog.btrim(p_notes), ''),
    case when v_status = 'confirmed' then pg_catalog.now() else null end
  )
  returning * into v_enrollment;

  if v_status = 'confirmed' then
    insert into public.payment_records (
      enrollment_id, provider_id, family_profile_id, kind, payment_mode,
      status, amount_cents, platform_fee_cents, provider_payout_cents, currency
    ) values (
      v_enrollment.id, v_provider_id, v_user_id, 'charge', 'free',
      'succeeded', 0, 0, 0, v_currency
    );

    insert into public.notifications (
      profile_id, type, title_en, title_zh, body_en, body_zh, href
    ) values (
      v_user_id,
      'enrollment_confirmed',
      'Enrollment confirmed',
      '报名已确认',
      'Your spot has been confirmed.',
      '您的名额已确认。',
      '/account/enrollments'
    );
  elsif v_status = 'waitlisted' then
    insert into public.notifications (
      profile_id, type, title_en, title_zh, body_en, body_zh, href
    ) values (
      v_user_id,
      'enrollment_waitlisted',
      'Added to waitlist',
      '已加入候补名单',
      'This session is currently full. You have been added to the waitlist.',
      '当前场次名额已满，您已加入候补名单。',
      '/account/enrollments'
    );
  end if;

  return v_enrollment;
end;
$$;
