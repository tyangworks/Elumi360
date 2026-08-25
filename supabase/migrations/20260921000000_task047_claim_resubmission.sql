create or replace function public.resubmit_provider_claim_request(
  p_claim_id uuid,
  p_relationship_declaration text,
  p_applicant_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim public.provider_claim_requests;
  v_declaration text := pg_catalog.btrim(coalesce(p_relationship_declaration, ''));
  v_note text := nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_applicant_note, '')), 2000), '');
begin
  if (select auth.uid()) is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if pg_catalog.char_length(v_declaration) not between 10 and 2000 then
    raise exception using errcode = 'P0001', message = 'Claim declaration is invalid.';
  end if;
  select * into v_claim
  from public.provider_claim_requests
  where id = p_claim_id
  for update;
  if not found or v_claim.claimant_profile_id <> (select auth.uid()) then
    raise exception using errcode = '42501', message = 'Operation authorization denied.';
  end if;
  if v_claim.status <> 'needs_information'::public.provider_claim_request_status then
    raise exception using errcode = 'P0001', message = 'Claim request is not awaiting information.';
  end if;
  update public.provider_claim_requests
  set status = 'pending'::public.provider_claim_request_status,
      relationship_declaration = v_declaration,
      applicant_note = v_note,
      decision_reason = null,
      reviewed_by = null,
      reviewed_at = null
  where id = v_claim.id;
  return v_claim.id;
end;
$$;

revoke all on function public.resubmit_provider_claim_request(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.resubmit_provider_claim_request(uuid, text, text)
  to authenticated;
