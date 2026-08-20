alter type public.provider_claim_request_status add value 'approved';
alter type public.provider_claim_request_status add value 'rejected';
alter type public.provider_import_record_status add value 'published';

grant select on table public.providers to authenticated;
grant select on table public.provider_import_batches to authenticated;
grant select on table public.provider_import_records to authenticated;

create policy providers_select_admin
on public.providers
for select
to authenticated
using (public.has_platform_role('admin'::public.platform_role));

create policy provider_import_batches_select_admin
on public.provider_import_batches
for select
to authenticated
using (public.has_platform_role('admin'::public.platform_role));

create policy provider_import_records_select_admin
on public.provider_import_records
for select
to authenticated
using (public.has_platform_role('admin'::public.platform_role));

create policy provider_claim_requests_select_admin
on public.provider_claim_requests
for select
to authenticated
using (public.has_platform_role('admin'::public.platform_role));
