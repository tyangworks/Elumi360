drop function public.get_admin_import_records();

create function public.get_admin_import_records()
returns table (
  id uuid,
  batch_id uuid,
  source_key text,
  source_run_id text,
  source_record_id text,
  normalized_slug text,
  normalized_name text,
  status public.provider_import_record_status,
  provider_id uuid,
  source_url text,
  validation_errors jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;

  return query
  select r.id, r.batch_id, b.source_key, b.source_run_id, r.source_record_id,
    r.normalized_slug, r.normalized_name, r.status, r.provider_id,
    r.source_url, r.validation_errors, r.created_at
  from public.provider_import_records r
  join public.provider_import_batches b on b.id = r.batch_id
  order by r.created_at asc;
end;
$$;

revoke all on function public.get_admin_import_records() from public, anon, authenticated;
grant execute on function public.get_admin_import_records() to authenticated;
