-- The existing owner-only profiles RLS policies also cover the private address.
alter table public.profiles
  add column address_line1 varchar(120),
  add column address_line2 varchar(120),
  add column city varchar(120),
  add column region varchar(120),
  add column postal_code varchar(20),
  add column country varchar(80);

grant update (address_line1,address_line2,city,region,postal_code,country)
on public.profiles to authenticated;
