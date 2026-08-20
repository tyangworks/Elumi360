create function public.get_published_provider_slug(p_record_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text;
begin
  if not public.has_platform_role('admin'::public.platform_role) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;

  select p.slug
  into v_slug
  from public.provider_import_records r
  join public.providers p on p.id = r.provider_id
  where r.id = p_record_id
    and r.status = 'published'::public.provider_import_record_status;

  return v_slug;
end;
$$;

revoke all on function public.get_published_provider_slug(uuid) from public, anon, authenticated;
grant execute on function public.get_published_provider_slug(uuid) to authenticated;
