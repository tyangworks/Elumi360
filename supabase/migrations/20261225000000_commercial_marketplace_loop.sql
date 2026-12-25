-- Commercial Marketplace Loop Migration
-- Adds:
--   1. Program & Session pricing (default CAD) + Provider Stripe Connect metadata
--   2. Family children & favorites (owner-only RLS)
--   3. Enrollments & Payment ledger with Stripe Connect commission split + atomic inventory RPCs
--   4. Provider inquiries & user-scoped in-app notifications
--   5. Provider reviews & ratings (public published reads, verified-enrollment server flag)
--   6. Provider staff invitations & atomic acceptance RPC

-- ---------------------------------------------------------------------------
-- 1. Pricing & Stripe Connect metadata
-- ---------------------------------------------------------------------------

alter table public.programs
  add column if not exists price_cents integer
    check (price_cents is null or (price_cents >= 0 and price_cents <= 100000000)),
  add column if not exists currency text not null default 'CAD'
    check (currency ~ '^[A-Z]{3}$');

alter table public.sessions
  add column if not exists price_cents integer
    check (price_cents is null or (price_cents >= 0 and price_cents <= 100000000)),
  add column if not exists currency text not null default 'CAD'
    check (currency ~ '^[A-Z]{3}$');

create table public.provider_payment_accounts (
  provider_id uuid primary key references public.providers (id) on delete cascade,
  stripe_connect_account_id text,
  onboarding_status text not null default 'not_connected'
    check (onboarding_status in ('not_connected', 'pending', 'active', 'restricted')),
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  platform_fee_bps integer not null default 1000
    check (platform_fee_bps >= 0 and platform_fee_bps <= 5000),
  currency text not null default 'CAD'
    check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create function public.set_commercial_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.set_commercial_updated_at() from public, anon, authenticated;

create trigger provider_payment_accounts_updated_at
before update on public.provider_payment_accounts
for each row execute function public.set_commercial_updated_at();

revoke all on table public.provider_payment_accounts from public, anon, authenticated;
grant select, insert, update on table public.provider_payment_accounts to authenticated;

alter table public.provider_payment_accounts enable row level security;

create policy provider_payment_accounts_member_read
on public.provider_payment_accounts
for select to authenticated
using (
  public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
);

create policy provider_payment_accounts_owner_write
on public.provider_payment_accounts
for all to authenticated
using (
  exists (
    select 1 from public.provider_memberships m
    where m.provider_id = provider_payment_accounts.provider_id
      and m.profile_id = (select auth.uid())
      and m.role = 'owner'::public.provider_membership_role
      and m.status = 'active'::public.provider_membership_status
  )
  or public.has_platform_role('admin'::public.platform_role)
)
with check (
  exists (
    select 1 from public.provider_memberships m
    where m.provider_id = provider_payment_accounts.provider_id
      and m.profile_id = (select auth.uid())
      and m.role = 'owner'::public.provider_membership_role
      and m.status = 'active'::public.provider_membership_status
  )
  or public.has_platform_role('admin'::public.platform_role)
);

-- ---------------------------------------------------------------------------
-- 2. Family children & favorites
-- ---------------------------------------------------------------------------

create table public.family_children (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null check (pg_catalog.char_length(pg_catalog.btrim(display_name)) between 1 and 80),
  birth_year integer check (birth_year is null or (birth_year >= 1990 and birth_year <= 2035)),
  allergies_notes text check (allergies_notes is null or pg_catalog.char_length(allergies_notes) <= 500),
  emergency_contact_name text check (emergency_contact_name is null or pg_catalog.char_length(emergency_contact_name) <= 100),
  emergency_contact_phone text check (emergency_contact_phone is null or pg_catalog.char_length(emergency_contact_phone) <= 40),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index family_children_profile_idx on public.family_children (profile_id);

create trigger family_children_updated_at
before update on public.family_children
for each row execute function public.set_commercial_updated_at();

revoke all on table public.family_children from public, anon, authenticated;
grant select, insert, update, delete on table public.family_children to authenticated;

alter table public.family_children enable row level security;

create policy family_children_owner_all
on public.family_children
for all to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

create table public.family_favorites (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  program_id uuid references public.programs (id) on delete cascade,
  created_at timestamptz not null default pg_catalog.now(),
  unique nulls not distinct (profile_id, provider_id, program_id)
);

create index family_favorites_profile_idx on public.family_favorites (profile_id);

revoke all on table public.family_favorites from public, anon, authenticated;
grant select, insert, delete on table public.family_favorites to authenticated;

alter table public.family_favorites enable row level security;

create policy family_favorites_owner_all
on public.family_favorites
for all to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

-- ---------------------------------------------------------------------------
-- 3. Notifications (in-app inbox)
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in (
    'enrollment_confirmed',
    'enrollment_waitlisted',
    'enrollment_cancelled',
    'inquiry_received',
    'inquiry_replied',
    'review_posted',
    'invitation_sent',
    'system'
  )),
  title_en text not null check (pg_catalog.char_length(title_en) between 1 and 160),
  title_zh text not null check (pg_catalog.char_length(title_zh) between 1 and 160),
  body_en text not null check (pg_catalog.char_length(body_en) <= 1000),
  body_zh text not null check (pg_catalog.char_length(body_zh) <= 1000),
  href text check (href is null or (href like '/%' and pg_catalog.char_length(href) <= 240)),
  read_at timestamptz,
  created_at timestamptz not null default pg_catalog.now()
);

create index notifications_profile_created_idx
  on public.notifications (profile_id, created_at desc);

revoke all on table public.notifications from public, anon, authenticated;
grant select, update on table public.notifications to authenticated;

alter table public.notifications enable row level security;

create policy notifications_owner_select
on public.notifications
for select to authenticated
using ((select auth.uid()) = profile_id);

create policy notifications_owner_update
on public.notifications
for update to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

-- ---------------------------------------------------------------------------
-- 4. Enrollments & Payment Ledger (Stripe Connect commission model)
-- ---------------------------------------------------------------------------

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  family_profile_id uuid not null references public.profiles (id) on delete cascade,
  child_id uuid references public.family_children (id) on delete set null,
  provider_id uuid not null references public.providers (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  occurrence_id uuid not null references public.occurrences (id) on delete cascade,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'confirmed', 'waitlisted', 'cancelled', 'refunded')),
  quantity integer not null default 1 check (quantity >= 1 and quantity <= 20),
  unit_price_cents integer not null default 0 check (unit_price_cents >= 0),
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  platform_fee_cents integer not null default 0 check (platform_fee_cents >= 0),
  provider_payout_cents integer not null default 0 check (provider_payout_cents >= 0),
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  payment_mode text not null default 'mock'
    check (payment_mode in ('free', 'mock', 'stripe_connect')),
  payment_intent_id text,
  checkout_session_id text,
  notes text check (notes is null or pg_catalog.char_length(notes) <= 500),
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint enrollments_split_matches_subtotal check (
    platform_fee_cents + provider_payout_cents = subtotal_cents
  )
);

create index enrollments_family_idx on public.enrollments (family_profile_id, created_at desc);
create index enrollments_provider_idx on public.enrollments (provider_id, created_at desc);
create index enrollments_occurrence_idx on public.enrollments (occurrence_id);

create trigger enrollments_updated_at
before update on public.enrollments
for each row execute function public.set_commercial_updated_at();

revoke all on table public.enrollments from public, anon, authenticated;
grant select on table public.enrollments to authenticated;

alter table public.enrollments enable row level security;

create policy enrollments_family_or_provider_read
on public.enrollments
for select to authenticated
using (
  (select auth.uid()) = family_profile_id
  or public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
);

create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  family_profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('charge', 'refund')),
  payment_mode text not null check (payment_mode in ('free', 'mock', 'stripe_connect')),
  status text not null check (status in ('succeeded', 'pending', 'failed', 'refunded')),
  amount_cents integer not null check (amount_cents >= 0),
  platform_fee_cents integer not null default 0 check (platform_fee_cents >= 0),
  provider_payout_cents integer not null default 0 check (provider_payout_cents >= 0),
  currency text not null default 'CAD' check (currency ~ '^[A-Z]{3}$'),
  external_reference text,
  created_at timestamptz not null default pg_catalog.now()
);

create index payment_records_enrollment_idx on public.payment_records (enrollment_id);
create index payment_records_provider_idx on public.payment_records (provider_id, created_at desc);

revoke all on table public.payment_records from public, anon, authenticated;
grant select on table public.payment_records to authenticated;

alter table public.payment_records enable row level security;

create policy payment_records_family_or_provider_read
on public.payment_records
for select to authenticated
using (
  (select auth.uid()) = family_profile_id
  or public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
);

-- Atomic enrollment hold (locks inventory row, computes commission split)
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

  select coalesce(pa.platform_fee_bps, 1000)
  into v_fee_bps
  from public.provider_payment_accounts pa
  where pa.provider_id = v_provider_id;
  v_fee_bps := coalesce(v_fee_bps, 1000);

  v_subtotal := v_unit_price * p_quantity;
  v_fee := (v_subtotal * v_fee_bps) / 10000;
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

revoke all on function public.create_enrollment_hold(uuid, uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.create_enrollment_hold(uuid, uuid, integer, text, text) to authenticated;

-- Atomic payment confirmation (moves held -> confirmed, writes payment ledger)
create or replace function public.confirm_enrollment_payment(
  p_enrollment_id uuid,
  p_payment_intent_id text default null,
  p_checkout_session_id text default null
)
returns public.enrollments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_enrollment public.enrollments%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select * into v_enrollment
  from public.enrollments
  where id = p_enrollment_id
  for update;

  if v_enrollment.id is null then
    raise exception 'Enrollment not found.' using errcode = 'P0002';
  end if;

  if v_enrollment.family_profile_id <> v_user_id
    and not public.has_platform_role('admin'::public.platform_role) then
    raise exception 'Forbidden.' using errcode = '42501';
  end if;

  if v_enrollment.status = 'confirmed' then
    return v_enrollment;
  end if;

  if v_enrollment.status <> 'pending_payment' then
    raise exception 'Enrollment cannot be confirmed in current status.' using errcode = '22023';
  end if;

  update public.occurrence_inventory
  set
    held_count = greatest(0, held_count - v_enrollment.quantity),
    confirmed_count = confirmed_count + v_enrollment.quantity
  where occurrence_id = v_enrollment.occurrence_id;

  update public.enrollments
  set
    status = 'confirmed',
    payment_intent_id = coalesce(p_payment_intent_id, payment_intent_id),
    checkout_session_id = coalesce(p_checkout_session_id, checkout_session_id),
    confirmed_at = pg_catalog.now()
  where id = v_enrollment.id
  returning * into v_enrollment;

  insert into public.payment_records (
    enrollment_id, provider_id, family_profile_id, kind, payment_mode,
    status, amount_cents, platform_fee_cents, provider_payout_cents, currency,
    external_reference
  ) values (
    v_enrollment.id,
    v_enrollment.provider_id,
    v_enrollment.family_profile_id,
    'charge',
    v_enrollment.payment_mode,
    'succeeded',
    v_enrollment.subtotal_cents,
    v_enrollment.platform_fee_cents,
    v_enrollment.provider_payout_cents,
    v_enrollment.currency,
    coalesce(p_payment_intent_id, p_checkout_session_id)
  );

  insert into public.notifications (
    profile_id, type, title_en, title_zh, body_en, body_zh, href
  ) values (
    v_enrollment.family_profile_id,
    'enrollment_confirmed',
    'Payment received & enrollment confirmed',
    '支付成功，报名已确认',
    'Your payment succeeded and your spot is confirmed.',
    '支付已成功，您的上课名额已确认。',
    '/account/enrollments'
  );

  return v_enrollment;
end;
$$;

revoke all on function public.confirm_enrollment_payment(uuid, text, text) from public, anon, authenticated;
grant execute on function public.confirm_enrollment_payment(uuid, text, text) to authenticated;

-- Atomic enrollment cancellation (releases held/confirmed inventory)
create or replace function public.cancel_enrollment(
  p_enrollment_id uuid
)
returns public.enrollments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_enrollment public.enrollments%rowtype;
  v_next_status text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select * into v_enrollment
  from public.enrollments
  where id = p_enrollment_id
  for update;

  if v_enrollment.id is null then
    raise exception 'Enrollment not found.' using errcode = 'P0002';
  end if;

  if v_enrollment.family_profile_id <> v_user_id
    and not public.location_is_member(v_enrollment.provider_id)
    and not public.has_platform_role('admin'::public.platform_role) then
    raise exception 'Forbidden.' using errcode = '42501';
  end if;

  if v_enrollment.status in ('cancelled', 'refunded') then
    return v_enrollment;
  end if;

  if v_enrollment.status = 'pending_payment' then
    update public.occurrence_inventory
    set held_count = greatest(0, held_count - v_enrollment.quantity)
    where occurrence_id = v_enrollment.occurrence_id;
    v_next_status := 'cancelled';
  elsif v_enrollment.status = 'confirmed' then
    update public.occurrence_inventory
    set confirmed_count = greatest(0, confirmed_count - v_enrollment.quantity)
    where occurrence_id = v_enrollment.occurrence_id;
    v_next_status := case when v_enrollment.subtotal_cents > 0 then 'refunded' else 'cancelled' end;
  else
    v_next_status := 'cancelled';
  end if;

  update public.enrollments
  set
    status = v_next_status,
    cancelled_at = pg_catalog.now()
  where id = v_enrollment.id
  returning * into v_enrollment;

  if v_next_status = 'refunded' then
    insert into public.payment_records (
      enrollment_id, provider_id, family_profile_id, kind, payment_mode,
      status, amount_cents, platform_fee_cents, provider_payout_cents, currency
    ) values (
      v_enrollment.id,
      v_enrollment.provider_id,
      v_enrollment.family_profile_id,
      'refund',
      v_enrollment.payment_mode,
      'refunded',
      v_enrollment.subtotal_cents,
      v_enrollment.platform_fee_cents,
      v_enrollment.provider_payout_cents,
      v_enrollment.currency
    );
  end if;

  insert into public.notifications (
    profile_id, type, title_en, title_zh, body_en, body_zh, href
  ) values (
    v_enrollment.family_profile_id,
    'enrollment_cancelled',
    case when v_next_status = 'refunded' then 'Enrollment refunded' else 'Enrollment cancelled' end,
    case when v_next_status = 'refunded' then '报名已取消并退款' else '报名已取消' end,
    'Your enrollment has been cancelled and inventory updated.',
    '您的报名已取消，名额已释放。',
    '/account/enrollments'
  );

  return v_enrollment;
end;
$$;

revoke all on function public.cancel_enrollment(uuid) from public, anon, authenticated;
grant execute on function public.cancel_enrollment(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Provider inquiries (Parent <-> Provider messaging)
-- ---------------------------------------------------------------------------

create table public.provider_inquiries (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  program_id uuid references public.programs (id) on delete set null,
  family_profile_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null check (pg_catalog.char_length(pg_catalog.btrim(subject)) between 1 and 160),
  message text not null check (pg_catalog.char_length(pg_catalog.btrim(message)) between 1 and 2000),
  reply_message text check (reply_message is null or pg_catalog.char_length(reply_message) <= 2000),
  replied_by_profile_id uuid references public.profiles (id) on delete set null,
  replied_at timestamptz,
  status text not null default 'open' check (status in ('open', 'replied', 'closed')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index provider_inquiries_provider_idx on public.provider_inquiries (provider_id, created_at desc);
create index provider_inquiries_family_idx on public.provider_inquiries (family_profile_id, created_at desc);

create trigger provider_inquiries_updated_at
before update on public.provider_inquiries
for each row execute function public.set_commercial_updated_at();

revoke all on table public.provider_inquiries from public, anon, authenticated;
grant select, insert, update on table public.provider_inquiries to authenticated;

alter table public.provider_inquiries enable row level security;

create policy provider_inquiries_select
on public.provider_inquiries
for select to authenticated
using (
  (select auth.uid()) = family_profile_id
  or public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
);

create policy provider_inquiries_family_insert
on public.provider_inquiries
for insert to authenticated
with check ((select auth.uid()) = family_profile_id);

create policy provider_inquiries_member_update
on public.provider_inquiries
for update to authenticated
using (
  public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
)
with check (
  public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
);

-- ---------------------------------------------------------------------------
-- 6. Provider reviews & ratings
-- ---------------------------------------------------------------------------

create table public.provider_reviews (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  program_id uuid references public.programs (id) on delete set null,
  author_profile_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text not null check (pg_catalog.char_length(pg_catalog.btrim(title)) between 1 and 120),
  body text not null check (pg_catalog.char_length(pg_catalog.btrim(body)) between 1 and 2000),
  verified_enrollment boolean not null default false,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique (provider_id, author_profile_id)
);

create index provider_reviews_provider_idx on public.provider_reviews (provider_id, created_at desc);

create trigger provider_reviews_updated_at
before update on public.provider_reviews
for each row execute function public.set_commercial_updated_at();

revoke all on table public.provider_reviews from public, anon, authenticated;
grant select on table public.provider_reviews to anon, authenticated;
grant insert, update, delete on table public.provider_reviews to authenticated;

alter table public.provider_reviews enable row level security;

create policy provider_reviews_public_read
on public.provider_reviews
for select to anon, authenticated
using (
  status = 'published'
  or (select auth.uid()) = author_profile_id
  or public.has_platform_role('admin'::public.platform_role)
);

create policy provider_reviews_author_insert
on public.provider_reviews
for insert to authenticated
with check ((select auth.uid()) = author_profile_id);

create policy provider_reviews_author_update
on public.provider_reviews
for update to authenticated
using ((select auth.uid()) = author_profile_id)
with check ((select auth.uid()) = author_profile_id);

create policy provider_reviews_author_delete
on public.provider_reviews
for delete to authenticated
using (
  (select auth.uid()) = author_profile_id
  or public.has_platform_role('admin'::public.platform_role)
);

-- ---------------------------------------------------------------------------
-- 7. Provider staff invitations
-- ---------------------------------------------------------------------------

create table public.provider_invitations (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  email text not null check (pg_catalog.char_length(pg_catalog.btrim(email)) between 3 and 254),
  role public.provider_membership_role not null default 'staff'::public.provider_membership_role,
  token text not null unique check (pg_catalog.char_length(token) between 16 and 128),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by_profile_id uuid not null references public.profiles (id) on delete cascade,
  accepted_by_profile_id uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default (pg_catalog.now() + interval '7 days'),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index provider_invitations_provider_idx on public.provider_invitations (provider_id, created_at desc);

create trigger provider_invitations_updated_at
before update on public.provider_invitations
for each row execute function public.set_commercial_updated_at();

revoke all on table public.provider_invitations from public, anon, authenticated;
grant select, insert, update on table public.provider_invitations to authenticated;

alter table public.provider_invitations enable row level security;

create policy provider_invitations_member_read
on public.provider_invitations
for select to authenticated
using (
  public.location_is_member(provider_id)
  or public.has_platform_role('admin'::public.platform_role)
);

create policy provider_invitations_owner_insert
on public.provider_invitations
for insert to authenticated
with check (
  exists (
    select 1 from public.provider_memberships m
    where m.provider_id = provider_invitations.provider_id
      and m.profile_id = (select auth.uid())
      and m.role = 'owner'::public.provider_membership_role
      and m.status = 'active'::public.provider_membership_status
  )
  or public.has_platform_role('admin'::public.platform_role)
);

create policy provider_invitations_owner_update
on public.provider_invitations
for update to authenticated
using (
  exists (
    select 1 from public.provider_memberships m
    where m.provider_id = provider_invitations.provider_id
      and m.profile_id = (select auth.uid())
      and m.role = 'owner'::public.provider_membership_role
      and m.status = 'active'::public.provider_membership_status
  )
  or public.has_platform_role('admin'::public.platform_role)
)
with check (
  exists (
    select 1 from public.provider_memberships m
    where m.provider_id = provider_invitations.provider_id
      and m.profile_id = (select auth.uid())
      and m.role = 'owner'::public.provider_membership_role
      and m.status = 'active'::public.provider_membership_status
  )
  or public.has_platform_role('admin'::public.platform_role)
);

create or replace function public.accept_provider_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_inv public.provider_invitations%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select u.email into v_email from auth.users u where u.id = v_user_id;

  select * into v_inv
  from public.provider_invitations
  where token = pg_catalog.btrim(p_token)
  for update;

  if v_inv.id is null then
    raise exception 'Invitation not found.' using errcode = 'P0002';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'Invitation is no longer active.' using errcode = '22023';
  end if;

  if v_inv.expires_at < pg_catalog.now() then
    update public.provider_invitations set status = 'expired' where id = v_inv.id;
    raise exception 'Invitation has expired.' using errcode = '22023';
  end if;

  if v_email is null or pg_catalog.lower(v_email) <> pg_catalog.lower(v_inv.email) then
    raise exception 'Invitation email does not match signed-in account.' using errcode = '42501';
  end if;

  insert into public.provider_memberships (provider_id, profile_id, role, status)
  values (
    v_inv.provider_id,
    v_user_id,
    case
      when v_inv.role = 'owner'::public.provider_membership_role
        and exists (
          select 1 from public.provider_memberships m
          where m.provider_id = v_inv.provider_id
            and m.role = 'owner'::public.provider_membership_role
            and m.status = 'active'::public.provider_membership_status
        )
      then 'staff'::public.provider_membership_role
      else v_inv.role
    end,
    'active'::public.provider_membership_status
  )
  on conflict (provider_id, profile_id) do update
  set status = 'active'::public.provider_membership_status;

  update public.provider_invitations
  set
    status = 'accepted',
    accepted_by_profile_id = v_user_id
  where id = v_inv.id;

  insert into public.notifications (
    profile_id, type, title_en, title_zh, body_en, body_zh, href
  ) values (
    v_user_id,
    'invitation_sent',
    'You joined a Provider team',
    '您已加入机构团队',
    'Your team invitation has been accepted.',
    '您已成功接受机构团队邀请。',
    '/provider/' || v_inv.provider_id::text
  );

  return v_inv.provider_id;
end;
$$;

revoke all on function public.accept_provider_invitation(text) from public, anon, authenticated;
grant execute on function public.accept_provider_invitation(text) to authenticated;
