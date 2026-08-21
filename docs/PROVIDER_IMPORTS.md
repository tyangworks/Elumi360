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
