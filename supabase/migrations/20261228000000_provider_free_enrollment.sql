-- Opt in to a zero default, or return a free program to unpriced.
-- Never modify a paid program, session overrides or existing bookings.
create function public.provider_set_free_enrollment(
  p_program_id uuid, p_provider_id uuid, p_expected_updated_at timestamptz, p_free boolean
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coalesce(public.location_is_member(p_provider_id),false) then
    raise exception 'Provider membership required' using errcode='42501';
  end if;
  update public.programs
     set price_cents = case when p_free then 0 else null end
   where id = p_program_id and provider_id = p_provider_id
     and updated_at = p_expected_updated_at
     and ((p_free and price_cents is null) or (not p_free and price_cents=0));
  if not found then
    raise exception 'Review the current program' using errcode='40001';
  end if;
end $$;
revoke all on function public.provider_set_free_enrollment(uuid,uuid,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.provider_set_free_enrollment(uuid,uuid,timestamptz,boolean) to authenticated;
notify pgrst,'reload schema';
