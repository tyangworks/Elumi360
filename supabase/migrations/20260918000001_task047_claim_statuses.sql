alter type public.provider_claim_request_status add value if not exists 'under_review';
alter type public.provider_claim_request_status add value if not exists 'needs_information';
alter type public.provider_claim_request_status add value if not exists 'approved';
alter type public.provider_claim_request_status add value if not exists 'rejected';
