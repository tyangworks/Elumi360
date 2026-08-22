# Provider imports

TASK-011 adds a private provenance boundary for controlled source imports. A
source/run pair owns a batch, and each source record is idempotent within that
batch. TASK-016 extends the canonical catalog and records the source
identifier, optional URL, raw payload, normalized identity and catalog facts,
validation errors, dedupe status, and linked Provider.

Canonical imported catalog facts are the Provider name and slug plus optional
profile fields (descriptions, locale variants, audience, service area, public
contacts, approved links, and images). All values are
trimmed and bounded before reaching the database. These fields are catalog
facts only; ratings, popularity, reviews, advertising signals, and later
domain data are not part of ingestion.

Only an authenticated user with the existing database-owned global `admin`
platform role may invoke the narrow ingestion function. There is no crawler,
queue, external credential, browser API, or import UI in this foundation.

Valid unseen records create an inactive Provider and a `pending` import record.
An existing normalized slug creates a `duplicate` record linked to the
existing Provider without overwriting it. Invalid records remain private with
structured errors and no Provider. Replaying the same source/run/record key
returns the original record and does not overwrite reviewed data. Inactive
imported Providers are excluded by the existing public Provider RLS policy
until the authorized publication workflow changes their status.

Raw payloads and import tables have no client table grants or public RLS
policies. Publication, claim, directory, and admin review workflows are owned
by later Public Alpha tasks.

## Admin workbench

TASK-024 exposes the existing ingestion boundary through `/admin/imports` for
platform admins. The workbench accepts bounded UTF-8 CSV text (maximum 1 MB
and 1,000 data rows), previews parsed
and normalized rows, reports malformed/unknown/duplicate rows, and requires a
source run ID before committing valid rows. Preview is read-only; fatal file
errors, including an oversized row count, stop the commit before ingestion;
the limit is shown with split-and-retry guidance. Row-level invalid and duplicate findings remain
eligible for partial commit. Each eligible row calls the existing idempotent
ingestion function and reports authoritative per-row outcomes without exposing
raw payloads.

Platform admins can export the explicit public Provider catalog projection from
the Admin catalog page. The export is UTF-8 CSV, deterministically ordered, and
does not include Auth users, private claim evidence, raw import payloads,
secrets, or unrelated PII.

The export uses the same stable header vocabulary as the importer and includes
the operational fields needed for faithful administration: `id`, `status`,
`created_at`, `updated_at`, `source_key`, and `source_run_id`. Its
`source_record_id` is the canonical Provider ID when no source record is
available, and `source_url` is preserved from the private provenance record.
The importer accepts these operational fields for round-trip compatibility
while mutation remains controlled by the existing normalized Provider
contract; source/run authorization remains explicit workbench input and never
comes from the CSV. Private Auth, claim, raw-payload, secret, and unrelated PII
fields remain excluded.
