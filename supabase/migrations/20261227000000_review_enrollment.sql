-- A read-only quote exposes only the fields needed to review a public session.
create function public.enrollment_quote(p_occurrence uuid)
returns table (
  provider_name text, provider_slug text, program_en text, program_zh text,
  session_en text, session_zh text, place text, starts_at timestamptz,
  ends_at timestamptz, timezone text, remaining integer, unit_cents integer, currency text
) language sql stable security definer set search_path = '' as $$
  select pr.name, pr.slug, p.title_en, p.title_zh, s.title_en, s.title_zh,
    concat_ws(', ', l.name, l.address_line1, l.city, l.region),
    o.starts_at, o.ends_at, o.timezone,
    i.capacity - i.held_count - i.reserved_count - i.confirmed_count,
    coalesce(s.price_cents,p.price_cents),
    case when s.price_cents is null then p.currency else s.currency end
  from public.occurrences o
  join public.sessions s on s.id=o.session_id
  join public.programs p on p.id=s.program_id
  join public.providers pr on pr.id=p.provider_id
  join public.activity_categories c on c.id=p.activity_category_id
  join public.occurrence_inventory i on i.occurrence_id=o.id
  left join public.locations l on l.id=o.location_id and l.provider_id=pr.id and l.status='active'
  where auth.uid() is not null and o.id=p_occurrence and o.status='scheduled'
    and o.ends_at>statement_timestamp() and s.status='published' and p.status='published'
    and pr.status='active' and c.status='active' and (o.location_id is null or l.id is not null)
$$;
revoke all on function public.enrollment_quote(uuid) from public,anon,authenticated;
grant execute on function public.enrollment_quote(uuid) to authenticated;

alter table public.enrollments add column review_id uuid;
create unique index enrollment_review_once on public.enrollments(family_profile_id,review_id)
  where review_id is not null;

-- Only this entry point is exposed. A changed price, schedule or waitlist decision
-- must be reviewed again. No paid holds while verified settlement is unavailable.
create function public.submit_reviewed_enrollment(
  p_review uuid,p_occurrence uuid,p_child text,p_quantity integer,p_notes text,
  p_unit integer,p_currency text,p_start timestamptz,p_end timestamptz,p_waitlist boolean
) returns public.enrollments language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  q record;
  saved public.enrollments;
begin
  if actor is null or p_review is null or p_quantity is null or p_quantity not between 1 and 20 then
    raise exception 'Invalid review' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text || p_review::text,0));
  select * into saved from public.enrollments where family_profile_id=actor and review_id=p_review;
  if found then
    if saved.occurrence_id is distinct from p_occurrence or saved.quantity<>p_quantity
      or saved.child_id is distinct from nullif(p_child,'')::uuid
      or saved.notes is distinct from nullif(btrim(p_notes),'') then
      raise exception 'Review already used' using errcode='P0001';
    end if;
    return saved;
  end if;
  perform 1 from public.occurrences o join public.sessions s on s.id=o.session_id
    join public.programs p on p.id=s.program_id where o.id=p_occurrence for share of o,s,p;
  perform 1 from public.occurrence_inventory where occurrence_id=p_occurrence for update;
  select * into q from public.enrollment_quote(p_occurrence);
  if not found or q.unit_cents is null or q.unit_cents is distinct from p_unit
    or q.currency is distinct from p_currency or q.currency not in ('CAD','USD')
    or q.starts_at is distinct from p_start or q.ends_at is distinct from p_end
    or (q.remaining<p_quantity) is distinct from p_waitlist then
    raise exception 'Review changed' using errcode='P0001';
  end if;
  if q.unit_cents>0 and not p_waitlist then
    raise exception 'Checkout unavailable' using errcode='P0002';
  end if;
  saved:=public.create_enrollment_hold(p_occurrence,nullif(p_child,'')::uuid,p_quantity,p_notes,'stripe_connect');
  update public.enrollments set review_id=p_review,currency=q.currency
    where id=saved.id returning * into saved;
  update public.payment_records set currency=q.currency where enrollment_id=saved.id and currency<>q.currency;
  return saved;
end $$;
revoke all on function public.create_enrollment_hold(uuid,uuid,integer,text,text) from public,anon,authenticated;
revoke all on function public.submit_reviewed_enrollment(uuid,uuid,text,integer,text,integer,text,timestamptz,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.submit_reviewed_enrollment(uuid,uuid,text,integer,text,integer,text,timestamptz,timestamptz,boolean) to authenticated;
