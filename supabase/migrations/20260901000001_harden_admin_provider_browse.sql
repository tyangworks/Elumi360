drop function public.admin_list_providers(text, public.provider_status, integer, integer);

create function public.admin_list_providers(
  p_query text default '', p_status public.provider_status default null,
  p_page integer default 1, p_page_size integer default 25,
  p_sort text default 'updated_desc'
)
returns setof public.providers language plpgsql security definer set search_path = '' as $$
declare v_page integer := greatest(1, least(coalesce(p_page, 1), 1000)); v_size integer := least(greatest(coalesce(p_page_size, 25), 1), 100); v_sort text := case when p_sort in ('name_asc','name_desc','updated_asc','updated_desc','status') then p_sort else 'updated_desc' end;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  return query select p.* from public.providers p
    where (coalesce(btrim(p_query), '') = '' or p.name ilike '%' || btrim(p_query) || '%' or p.slug ilike '%' || btrim(p_query) || '%')
      and (p_status is null or p.status = p_status)
    order by case when v_sort = 'name_asc' then lower(p.name) end asc, case when v_sort = 'name_desc' then lower(p.name) end desc, case when v_sort = 'updated_asc' then p.updated_at end asc, case when v_sort = 'updated_desc' then p.updated_at end desc, case when v_sort = 'status' then p.status::text end asc, p.id
    offset ((v_page - 1) * v_size) limit v_size + 1;
end; $$;

create function public.admin_get_provider(p_provider_id uuid)
returns public.providers language plpgsql security definer set search_path = '' as $$
declare v_provider public.providers;
begin
  if not public.has_platform_role('admin'::public.platform_role) then raise exception using errcode = '42501', message = 'Admin authorization required.'; end if;
  select p.* into v_provider from public.providers p where p.id = p_provider_id;
  if not found then raise exception using errcode = 'P0002', message = 'Provider unavailable.'; end if;
  return v_provider;
end; $$;

revoke all on function public.admin_list_providers(text, public.provider_status, integer, integer, text), public.admin_get_provider(uuid) from public, anon, authenticated;
grant execute on function public.admin_list_providers(text, public.provider_status, integer, integer, text), public.admin_get_provider(uuid) to authenticated;
