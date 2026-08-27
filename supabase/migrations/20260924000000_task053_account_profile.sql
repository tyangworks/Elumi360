alter table public.profiles
  add column contact_phone text,
  add column preferred_language text not null default 'en',
  add column timezone text not null default 'UTC';

alter table public.profiles
  add constraint profiles_contact_phone_check check (
    contact_phone is null or (
      pg_catalog.char_length(contact_phone) between 3 and 40
      and contact_phone = pg_catalog.btrim(contact_phone)
      and contact_phone ~ '^[+0-9(). -]+$'
    )
  ),
  add constraint profiles_preferred_language_check check (preferred_language in ('en', 'fr', 'zh')),
  add constraint profiles_timezone_check check (
    pg_catalog.char_length(pg_catalog.btrim(timezone)) between 1 and 64
  );

revoke update (display_name) on table public.profiles from authenticated;
grant update (display_name, contact_phone, preferred_language, timezone)
  on table public.profiles to authenticated;
