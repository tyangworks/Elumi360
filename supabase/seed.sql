-- Elumi360 local development seed.
-- TASK-003 intentionally contains no business seed rows.
-- Add deterministic INSERT statements as schemas are introduced.
-- Do not add DDL here; schema belongs in migrations.

insert into public.providers (id, slug, name, status)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'alpha-claims-provider',
  'Alpha Claims Provider',
  'active'
)
on conflict (id) do nothing;
